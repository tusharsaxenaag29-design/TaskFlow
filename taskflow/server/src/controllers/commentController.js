import { prisma } from '../config/prisma.js';
import { logActivity } from '../services/activityService.js';

export const createComment = async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    const { text } = req.body;

    const task = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!task) {
      return res.status(404).json({
        error: 'Not found',
        details: ['Task not found']
      });
    }

    const comment = await prisma.$transaction(async (tx) => {
      const created = await tx.comment.create({
        data: {
          text,
          taskId,
          userId: req.user.id
        },
        include: {
          user: { select: { id: true, name: true, email: true, avatarColor: true } }
        }
      });

      await logActivity(tx, {
        projectId: task.projectId,
        userId: req.user.id,
        action: 'COMMENT_ADDED',
        details: `${req.user.name} commented on "${task.title}"`
      });

      return created;
    });

    res.status(201).json(comment);
  } catch (err) {
    next(err);
  }
};

export const deleteComment = async (req, res, next) => {
  try {
    const commentId = parseInt(req.params.id, 10);

    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      include: {
        task: true
      }
    });

    if (!comment) {
      return res.status(404).json({
        error: 'Not found',
        details: ['Comment not found']
      });
    }

    // Role check: Author can delete, or project Owner
    const isAuthor = comment.userId === req.user.id;
    const isOwner = req.membership.role === 'OWNER';

    if (!isAuthor && !isOwner) {
      return res.status(403).json({
        error: 'Forbidden',
        details: ['You can only delete your own comments']
      });
    }

    await prisma.comment.delete({
      where: { id: commentId }
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
