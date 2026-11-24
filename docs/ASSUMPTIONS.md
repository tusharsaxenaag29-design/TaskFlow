# TaskFlow Assumptions & Design Decisions

This document records assumptions and design choices made during development to keep the implementation simple, robust, and completely faithful to the specification in `TaskFlow_Full_Project_Documentation.pdf` and `TaskFlow_Project_Synopsis.pdf`.

## 1. Database & Infrastructure
- **PostgreSQL**: Runs locally on port 5432 with database `taskflow`, user `postgres`, password `postgres`.
- **Prisma Schema**: Uses 9 core models (`User`, `Project`, `ProjectMember`, `Column`, `Task`, `Label`, `TaskLabel`, `Comment`, `Activity`, `RefreshToken`) matching section 7 of the Full Documentation.
- **Cascades**: Deleting a project cascades to its columns, tasks, labels, comments, and activity log. Deleting a user is out of scope in Phase 1.
- **Indexes**: Indexed on `tasks(projectId, columnId, position)`, `tasks(projectId, dueDate)`, and `activity(projectId, createdAt)`.

## 2. Authentication & Authorization
- **Access Tokens**: Short-lived JWT (15 minutes expiry) signed with `JWT_ACCESS_SECRET`.
- **Refresh Tokens**: 7 days expiry, SHA-256 hashed in database, stored in an `httpOnly`, `Secure` (in production / SameSite: 'lax' for local dev), `SameSite` cookie (`refreshToken`). Password change and logout revoke refresh tokens.
- **Role Enforcement**: Project-scoped roles `OWNER` and `MEMBER`. Owners have full administrative permissions (columns, members, project edit/delete, delete any task). Members can view, create tasks/comments, move tasks, and delete only tasks they created.

## 3. Position Ordering & Move Concurrency
- `position` is an integer (0-indexed). Moving a task within or across columns shifts all intervening task positions inside a single Prisma transaction, ensuring contiguous unique positions without collisions even during rapid moves.

## 4. AI Service
- The AI module is completely isolated in `server/src/ai/` with no database access. It only suggests and never writes to the database.
- Input size limits: 500 chars for `parse-task`, 300 chars for `breakdown`, 2000 chars for `suggest`.
- Rate limiting: 30 AI calls per user per hour; 5 summaries per project per hour.
- Fallback: Gracefully handles timeouts (10s for single queries, 20s for summary) and invalid outputs (1 retry, then 503 error), allowing users to manually create tasks.
