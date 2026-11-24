import { prisma } from '../config/prisma.js';

/**
 * Checks whether current user is a member of the project and has an allowed role.
 * Extracts project ID from req.params.projectId, req.params.id (when scoped to projects),
 * req.body.projectId, or indirectly from task, column, or comment resources.
 *
 * @param {Array<string>} allowedRoles e.g. ['OWNER'] or ['OWNER', 'MEMBER']
 */
export const requireRole = (allowedRoles = ['OWNER', 'MEMBER']) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          error: 'Unauthorized',
          details: ['Authentication required']
        });
      }

      let projectId = null;

      // Direct project ID parameter
      if (req.params.projectId) {
        projectId = parseInt(req.params.projectId, 10);
      } else if (req.baseUrl.includes('/projects') && req.params.id) {
        projectId = parseInt(req.params.id, 10);
      } else if (req.body && req.body.projectId) {
        projectId = parseInt(req.body.projectId, 10);
      } else if (req.query && req.query.projectId) {
        projectId = parseInt(req.query.projectId, 10);
      }

      // Indirect project lookup via task ID
      if (!projectId && req.baseUrl.includes('/tasks') && req.params.id) {
        const taskId = parseInt(req.params.id, 10);
        if (!isNaN(taskId)) {
          const task = await prisma.task.findUnique({
            where: { id: taskId },
            select: { id: true, projectId: true, createdById: true }
          });
          if (!task) {
            return res.status(404).json({
              error: 'Not found',
              details: ['Task not found']
            });
          }
          projectId = task.projectId;
          req.targetTask = task;
        }
      }

      // Indirect project lookup via column ID
      if (!projectId && req.baseUrl.includes('/columns') && req.params.id) {
        const columnId = parseInt(req.params.id, 10);
        if (!isNaN(columnId)) {
          const col = await prisma.column.findUnique({
            where: { id: columnId },
            select: { id: true, projectId: true }
          });
          if (!col) {
            return res.status(404).json({
              error: 'Not found',
              details: ['Column not found']
            });
          }
          projectId = col.projectId;
          req.targetColumn = col;
        }
      }

      // Indirect project lookup via comment ID
      if (!projectId && req.baseUrl.includes('/comments') && req.params.id) {
        const commentId = parseInt(req.params.id, 10);
        if (!isNaN(commentId)) {
          const comment = await prisma.comment.findUnique({
            where: { id: commentId },
            include: { task: true }
          });
          if (!comment) {
            return res.status(404).json({
              error: 'Not found',
              details: ['Comment not found']
            });
          }
          projectId = comment.task.projectId;
          req.targetComment = comment;
        }
      }

      if (!projectId || isNaN(projectId)) {
        return res.status(400).json({
          error: 'Validation failed',
          details: ['Could not determine project context for authorization']
        });
      }

      // Check project membership
      const membership = await prisma.projectMember.findUnique({
        where: {
          userId_projectId: {
            userId: req.user.id,
            projectId: projectId
          }
        }
      });

      if (!membership) {
        return res.status(403).json({
          error: 'Forbidden',
          details: ['You are not a member of this project']
        });
      }

      if (!allowedRoles.includes(membership.role)) {
        return res.status(403).json({
          error: 'Forbidden',
          details: [`Action requires role: ${allowedRoles.join(' or ')}`]
        });
      }

      req.membership = membership;
      req.projectId = projectId;
      next();
    } catch (err) {
      next(err);
    }
  };
};
