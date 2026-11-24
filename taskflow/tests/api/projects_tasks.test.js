import request from 'supertest';
import app from '../../server/src/app.js';
import { prisma } from '../../server/src/config/prisma.js';

describe('Projects, Columns, Tasks, Comments, Labels & Activity API', () => {
  let ownerToken = '';
  let ownerUser = null;
  let memberToken = '';
  let memberUser = null;
  let nonMemberToken = '';
  let nonMemberUser = null;

  let testProject = null;
  let defaultColumns = [];
  let testTask = null;
  let memberCreatedTask = null;

  beforeAll(async () => {
    // 1. Owner: demo@taskflow.com
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'demo@taskflow.com', password: 'demo1234' });
    ownerToken = loginRes.body.token;
    ownerUser = loginRes.body.user;

    // 2. Member: tushar@taskflow.com
    const memberLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'tushar@taskflow.com', password: 'password123' });
    memberToken = memberLoginRes.body.token;
    memberUser = memberLoginRes.body.user;

    // 3. Non-member: fresh user
    const nonMemberEmail = `outsider_${Date.now()}@taskflow.com`;
    const nonMemberRes = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Outsider User', email: nonMemberEmail, password: 'password123' });
    nonMemberToken = nonMemberRes.body.token;
    nonMemberUser = nonMemberRes.body.user;

    // Create a dedicated test project
    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Phase 2 Test Project',
        description: 'Testing RBAC, tasks, moves and stats'
      });

    testProject = projRes.body;
    defaultColumns = testProject.columns;

    // Add memberUser to this project as MEMBER
    await request(app)
      .post(`/api/projects/${testProject.id}/members`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: memberUser.email });

    // Create an initial task by owner
    const taskRes = await request(app)
      .post(`/api/projects/${testProject.id}/tasks`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Initial Owner Task',
        description: 'First task description',
        priority: 'HIGH',
        columnId: defaultColumns[0].id,
        assigneeId: memberUser.id
      });
    testTask = taskRes.body;

    // Create a task by member
    const memberTaskRes = await request(app)
      .post(`/api/projects/${testProject.id}/tasks`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        title: 'Member Created Task',
        description: 'Created by member',
        priority: 'LOW',
        columnId: defaultColumns[0].id
      });
    memberCreatedTask = memberTaskRes.body;
  });

  afterAll(async () => {
    if (testProject) {
      await prisma.project.deleteMany({ where: { id: testProject.id } });
    }
    await prisma.$disconnect();
  });

  describe('Project Creation & RBAC', () => {
    it('creates project with 4 default columns and OWNER role', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Default Columns Project' });

      expect(res.status).toBe(201);
      expect(res.body.columns.length).toBe(4);
      expect(res.body.columns.map(c => c.name)).toEqual(['To Do', 'In Progress', 'Review', 'Done']);
      expect(res.body.members[0].role).toBe('OWNER');

      // Cleanup
      await prisma.project.delete({ where: { id: res.body.id } });
    });

    it('returns 403 when non-member tries to view project', async () => {
      const res = await request(app)
        .get(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${nonMemberToken}`);
      expect(res.status).toBe(403);
      expect(res.body).toHaveProperty('error', 'Forbidden');
    });

    it('returns 403 when MEMBER tries to edit project name', async () => {
      const res = await request(app)
        .patch(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ name: 'Hacked Project Name' });
      expect(res.status).toBe(403);
      expect(res.body.details).toContain('Action requires role: OWNER');
    });

    it('returns 403 when MEMBER tries to delete project', async () => {
      const res = await request(app)
        .delete(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${memberToken}`);
      expect(res.status).toBe(403);
    });

    it('allows OWNER to edit project name', async () => {
      const res = await request(app)
        .patch(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Phase 2 Updated Project' });
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Phase 2 Updated Project');
    });
  });

  describe('Member Management & Task Unassignment', () => {
    it('returns 403 when MEMBER tries to add another member', async () => {
      const res = await request(app)
        .post(`/api/projects/${testProject.id}/members`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ email: nonMemberUser.email });
      expect(res.status).toBe(403);
    });

    it('returns 403 when MEMBER tries to remove a member', async () => {
      const res = await request(app)
        .delete(`/api/projects/${testProject.id}/members/${memberUser.id}`)
        .set('Authorization', `Bearer ${memberToken}`);
      expect(res.status).toBe(403);
    });

    it('unassigns tasks when OWNER removes a member', async () => {
      // First ensure task has memberUser as assignee
      const checkTask = await prisma.task.findUnique({ where: { id: testTask.id } });
      expect(checkTask.assigneeId).toBe(memberUser.id);

      // Owner removes member
      const removeRes = await request(app)
        .delete(`/api/projects/${testProject.id}/members/${memberUser.id}`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(removeRes.status).toBe(204);

      // Task should now be unassigned
      const updatedTask = await prisma.task.findUnique({ where: { id: testTask.id } });
      expect(updatedTask.assigneeId).toBeNull();

      // Removed member's next call should be refused with 403
      const accessRes = await request(app)
        .get(`/api/projects/${testProject.id}`)
        .set('Authorization', `Bearer ${memberToken}`);
      expect(accessRes.status).toBe(403);

      // Re-add member for subsequent tests
      await request(app)
        .post(`/api/projects/${testProject.id}/members`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: memberUser.email });
    });
  });

  describe('Columns Management & 403 Checks', () => {
    let customCol = null;

    it('returns 403 when MEMBER tries to create column', async () => {
      const res = await request(app)
        .post(`/api/projects/${testProject.id}/columns`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ name: 'Member Column' });
      expect(res.status).toBe(403);
    });

    it('allows OWNER to create a custom column', async () => {
      const res = await request(app)
        .post(`/api/projects/${testProject.id}/columns`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Testing Column' });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Testing Column');
      customCol = res.body;
    });

    it('returns 403 when MEMBER tries to rename or reorder column', async () => {
      const res = await request(app)
        .patch(`/api/columns/${customCol.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ name: 'Member Rename' });
      expect(res.status).toBe(403);
    });

    it('returns 403 when MEMBER tries to delete column', async () => {
      const res = await request(app)
        .delete(`/api/columns/${customCol.id}`)
        .set('Authorization', `Bearer ${memberToken}`);
      expect(res.status).toBe(403);
    });

    it('rejects deleting a non-empty column with 400', async () => {
      // Create a task inside customCol
      await prisma.task.create({
        data: {
          title: 'Blocking Task',
          columnId: customCol.id,
          position: 0,
          projectId: testProject.id,
          createdById: ownerUser.id
        }
      });

      const res = await request(app)
        .delete(`/api/columns/${customCol.id}`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(res.status).toBe(400);
      expect(res.body.details).toContain('Cannot delete column that contains tasks. Move or delete tasks first.');

      // Clear the task and successfully delete the column
      await prisma.task.deleteMany({ where: { columnId: customCol.id } });
      const delRes = await request(app)
        .delete(`/api/columns/${customCol.id}`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(delRes.status).toBe(204);
    });
  });

  describe('Tasks & Move Concurrency', () => {
    it('returns 403 when non-member lists tasks', async () => {
      const res = await request(app)
        .get(`/api/projects/${testProject.id}/tasks`)
        .set('Authorization', `Bearer ${nonMemberToken}`);
      expect(res.status).toBe(403);
    });

    it('bulk creates tasks in one transaction with goal label', async () => {
      const res = await request(app)
        .post(`/api/projects/${testProject.id}/tasks/bulk`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          columnId: defaultColumns[0].id,
          goalLabel: 'Launch Feature',
          tasks: [
            { title: 'Subtask 1', priority: 'HIGH' },
            { title: 'Subtask 2', priority: 'MEDIUM' },
            { title: 'Subtask 3', priority: 'LOW' }
          ]
        });

      expect(res.status).toBe(201);
      expect(res.body.length).toBe(3);
      expect(res.body[0].labels.some(l => l.label.name === 'Launch Feature')).toBe(true);
    });

    it('filters tasks by search, priority and label', async () => {
      const res = await request(app)
        .get(`/api/projects/${testProject.id}/tasks?search=Subtask&priority=HIGH&label=Launch%20Feature`)
        .set('Authorization', `Bearer ${memberToken}`);

      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
      expect(res.body[0].title).toBe('Subtask 1');
      expect(res.body[0].priority).toBe('HIGH');
    });

    it('moves a task to another column and updates activity log', async () => {
      const moveRes = await request(app)
        .patch(`/api/tasks/${testTask.id}/move`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          columnId: defaultColumns[1].id,
          position: 0
        });

      expect(moveRes.status).toBe(200);
      expect(moveRes.body.columnId).toBe(defaultColumns[1].id);
      expect(moveRes.body.position).toBe(0);

      // Verify activity entry TASK_MOVED
      const activity = await prisma.activity.findFirst({
        where: { projectId: testProject.id, action: 'TASK_MOVED' },
        orderBy: { createdAt: 'desc' }
      });
      expect(activity).toBeDefined();
      expect(activity.details).toContain('moved');
    });

    it('executes two rapid moves producing unique continuous positions', async () => {
      // Create two tasks in column 0
      const t1 = await prisma.task.create({
        data: { title: 'Rapid 1', columnId: defaultColumns[0].id, position: 0, projectId: testProject.id, createdById: ownerUser.id }
      });
      const t2 = await prisma.task.create({
        data: { title: 'Rapid 2', columnId: defaultColumns[0].id, position: 1, projectId: testProject.id, createdById: ownerUser.id }
      });

      // Target is column 2
      // Move t1 to position 0 and t2 to position 0 sequentially/rapidly
      await request(app)
        .patch(`/api/tasks/${t1.id}/move`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ columnId: defaultColumns[2].id, position: 0 });

      await request(app)
        .patch(`/api/tasks/${t2.id}/move`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ columnId: defaultColumns[2].id, position: 0 });

      const col2Tasks = await prisma.task.findMany({
        where: { projectId: testProject.id, columnId: defaultColumns[2].id },
        orderBy: { position: 'asc' }
      });

      const positions = col2Tasks.map(t => t.position);
      // Positions must be unique and continuous starting at 0
      const uniquePositions = [...new Set(positions)];
      expect(uniquePositions.length).toBe(positions.length);
      for (let i = 0; i < positions.length; i++) {
        expect(positions[i]).toBe(i);
      }
    });

    it('enforces deletion permission: MEMBER cannot delete task created by OWNER (403)', async () => {
      const res = await request(app)
        .delete(`/api/tasks/${testTask.id}`)
        .set('Authorization', `Bearer ${memberToken}`);

      expect(res.status).toBe(403);
      expect(res.body.details).toContain('Members can only delete tasks they created');
    });

    it('enforces deletion permission: MEMBER can delete task they created', async () => {
      const res = await request(app)
        .delete(`/api/tasks/${memberCreatedTask.id}`)
        .set('Authorization', `Bearer ${memberToken}`);

      expect(res.status).toBe(204);
    });

    it('allows OWNER to delete any task', async () => {
      const res = await request(app)
        .delete(`/api/tasks/${testTask.id}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(204);
    });
  });

  describe('Comments, Labels, Stats & Activity', () => {
    let commentTask = null;
    let createdComment = null;

    beforeAll(async () => {
      commentTask = await prisma.task.create({
        data: {
          title: 'Comment Target Task',
          columnId: defaultColumns[0].id,
          position: 0,
          projectId: testProject.id,
          createdById: ownerUser.id
        }
      });
    });

    it('returns 403 when non-member tries to add comment', async () => {
      const res = await request(app)
        .post(`/api/tasks/${commentTask.id}/comments`)
        .set('Authorization', `Bearer ${nonMemberToken}`)
        .send({ text: 'Unauthorized comment' });
      expect(res.status).toBe(403);
    });

    it('allows member to comment and author can delete own comment', async () => {
      const addRes = await request(app)
        .post(`/api/tasks/${commentTask.id}/comments`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ text: 'Helpful feedback from member' });

      expect(addRes.status).toBe(201);
      expect(addRes.body.text).toBe('Helpful feedback from member');
      createdComment = addRes.body;

      // Non-member cannot delete comment (403)
      const nonMemDel = await request(app)
        .delete(`/api/comments/${createdComment.id}`)
        .set('Authorization', `Bearer ${nonMemberToken}`);
      expect(nonMemDel.status).toBe(403);

      // Author can delete
      const delRes = await request(app)
        .delete(`/api/comments/${createdComment.id}`)
        .set('Authorization', `Bearer ${memberToken}`);
      expect(delRes.status).toBe(204);
    });

    it('returns 403 when non-member requests dashboard stats', async () => {
      const res = await request(app)
        .get(`/api/projects/${testProject.id}/stats`)
        .set('Authorization', `Bearer ${nonMemberToken}`);
      expect(res.status).toBe(403);
    });

    it('returns stats payload with status, priority, workload and overdue', async () => {
      const res = await request(app)
        .get(`/api/projects/${testProject.id}/stats`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('tasksByStatus');
      expect(res.body).toHaveProperty('tasksByPriority');
      expect(res.body).toHaveProperty('workloadPerMember');
      expect(res.body).toHaveProperty('overdueTasks');
      expect(Array.isArray(res.body.tasksByStatus)).toBe(true);
    });

    it('returns paginated activity feed', async () => {
      const res = await request(app)
        .get(`/api/projects/${testProject.id}/activity?page=1&limit=5`)
        .set('Authorization', `Bearer ${memberToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('activities');
      expect(res.body).toHaveProperty('total');
      expect(res.body.page).toBe(1);
      expect(res.body.limit).toBe(5);
    });
  });
});
