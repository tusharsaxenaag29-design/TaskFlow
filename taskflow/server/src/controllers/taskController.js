import { prisma } from '../config/prisma.js';
import * as taskService from '../services/taskService.js';
import { logActivity } from '../services/activityService.js';

export const listTasks = async (req, res, next) => {
  try {
    const projectId = req.projectId;
    const { search, priority, assigneeId, label, sortBy = 'position', order = 'asc' } = req.query;

    const where = { projectId };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (priority) {
      where.priority = priority;
    }

    if (assigneeId) {
      if (assigneeId === 'unassigned' || assigneeId === 'null') {
        where.assigneeId = null;
      } else {
        const idNum = parseInt(assigneeId, 10);
        if (!isNaN(idNum)) {
          where.assigneeId = idNum;
        }
      }
    }

    if (label) {
      where.labels = {
        some: {
          label: {
            name: { equals: label, mode: 'insensitive' }
          }
        }
      };
    }

    const tasks = await prisma.task.findMany({
      where,
      orderBy: { [sortBy]: order },
      include: {
        labels: { include: { label: true } },
        assignee: { select: { id: true, name: true, email: true, avatarColor: true } },
        creator: { select: { id: true, name: true, email: true, avatarColor: true } },
        column: { select: { id: true, name: true, position: true } }
      }
    });

    res.status(200).json(tasks);
  } catch (err) {
    next(err);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const projectId = req.projectId;
    const { title, description, priority = 'MEDIUM', dueDate, columnId, assigneeId, labelIds = [] } = req.body;

    // Verify column belongs to project
    const column = await prisma.column.findUnique({
      where: { id: columnId }
    });

    if (!column || column.projectId !== projectId) {
      return res.status(400).json({
        error: 'Validation failed',
        details: ['Target column does not belong to this project']
      });
    }

    // Verify assignee belongs to project if provided
    if (assigneeId) {
      const isMember = await prisma.projectMember.findUnique({
        where: {
          userId_projectId: {
            userId: assigneeId,
            projectId
          }
        }
      });
      if (!isMember) {
        return res.status(400).json({
          error: 'Validation failed',
          details: ['Assignee must be a member of this project']
        });
      }
    }

    const task = await prisma.$transaction(async (tx) => {
      const lastTask = await tx.task.findFirst({
        where: { projectId, columnId },
        orderBy: { position: 'desc' }
      });
      const nextPosition = lastTask ? lastTask.position + 1 : 0;

      const created = await tx.task.create({
        data: {
          title,
          description: description || null,
          priority,
          dueDate: dueDate ? new Date(dueDate) : null,
          position: nextPosition,
          columnId,
          projectId,
          assigneeId: assigneeId || null,
          createdById: req.user.id
        }
      });

      if (labelIds && labelIds.length > 0) {
        for (const labelId of labelIds) {
          await tx.taskLabel.create({
            data: {
              taskId: created.id,
              labelId
            }
          });
        }
      }

      await logActivity(tx, {
        projectId,
        userId: req.user.id,
        action: 'TASK_CREATED',
        details: `${req.user.name} created "${created.title}"`
      });

      return tx.task.findUnique({
        where: { id: created.id },
        include: {
          labels: { include: { label: true } },
          assignee: { select: { id: true, name: true, email: true, avatarColor: true } },
          creator: { select: { id: true, name: true, email: true, avatarColor: true } },
          column: { select: { id: true, name: true, position: true } }
        }
      });
    });

    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
};

export const bulkCreateTasks = async (req, res, next) => {
  try {
    const projectId = req.projectId;
    const { columnId, goalLabel, tasks } = req.body;

    let targetColumnId = columnId;
    if (!targetColumnId) {
      const defaultCol = await prisma.column.findFirst({
        where: { projectId },
        orderBy: { position: 'asc' }
      });
      if (!defaultCol) {
        return res.status(400).json({
          error: 'Validation failed',
          details: ['Project has no columns to add tasks to']
        });
      }
      targetColumnId = defaultCol.id;
    }

    const createdTasks = await prisma.$transaction(async (tx) => {
      let createdLabelId = null;
      if (goalLabel) {
        let label = await tx.label.findUnique({
          where: {
            projectId_name: {
              projectId,
              name: goalLabel
            }
          }
        });
        if (!label) {
          label = await tx.label.create({
            data: {
              name: goalLabel,
              color: '#8b5cf6',
              projectId
            }
          });
        }
        createdLabelId = label.id;
      }

      const lastTask = await tx.task.findFirst({
        where: { projectId, columnId: targetColumnId },
        orderBy: { position: 'desc' }
      });
      let currentPos = lastTask ? lastTask.position + 1 : 0;

      const results = [];
      for (const item of tasks) {
        const newTask = await tx.task.create({
          data: {
            title: item.title,
            description: item.description || null,
            priority: item.priority || 'MEDIUM',
            dueDate: item.dueDate ? new Date(item.dueDate) : null,
            position: currentPos++,
            columnId: targetColumnId,
            projectId,
            assigneeId: item.assigneeId || null,
            createdById: req.user.id
          }
        });

        const allLabelIds = new Set(item.labelIds || []);
        if (createdLabelId) {
          allLabelIds.add(createdLabelId);
        }

        for (const lId of allLabelIds) {
          await tx.taskLabel.create({
            data: {
              taskId: newTask.id,
              labelId: lId
            }
          });
        }

        await logActivity(tx, {
          projectId,
          userId: req.user.id,
          action: 'TASK_CREATED',
          details: `${req.user.name} created "${newTask.title}"`
        });

        results.push(newTask.id);
      }

      return tx.task.findMany({
        where: { id: { in: results } },
        include: {
          labels: { include: { label: true } },
          assignee: { select: { id: true, name: true, email: true, avatarColor: true } },
          creator: { select: { id: true, name: true, email: true, avatarColor: true } }
        }
      });
    });

    res.status(201).json(createdTasks);
  } catch (err) {
    next(err);
  }
};

export const getTask = async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.id, 10);

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        labels: { include: { label: true } },
        assignee: { select: { id: true, name: true, email: true, avatarColor: true } },
        creator: { select: { id: true, name: true, email: true, avatarColor: true } },
        column: { select: { id: true, name: true, position: true } },
        comments: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { id: true, name: true, email: true, avatarColor: true } }
          }
        }
      }
    });

    if (!task) {
      return res.status(404).json({
        error: 'Not found',
        details: ['Task not found']
      });
    }

    res.status(200).json(task);
  } catch (err) {
    next(err);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    const { title, description, priority, dueDate, columnId, assigneeId, labelIds } = req.body;

    const existing = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!existing) {
      return res.status(404).json({
        error: 'Not found',
        details: ['Task not found']
      });
    }

    if (assigneeId) {
      const isMember = await prisma.projectMember.findUnique({
        where: {
          userId_projectId: {
            userId: assigneeId,
            projectId: existing.projectId
          }
        }
      });
      if (!isMember) {
        return res.status(400).json({
          error: 'Validation failed',
          details: ['Assignee must be a member of this project']
        });
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updateData = {};
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (priority !== undefined) updateData.priority = priority;
      if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;
      if (assigneeId !== undefined) updateData.assigneeId = assigneeId;
      if (columnId !== undefined) updateData.columnId = columnId;

      const t = await tx.task.update({
        where: { id: taskId },
        data: updateData
      });

      if (labelIds !== undefined) {
        await tx.taskLabel.deleteMany({
          where: { taskId }
        });
        for (const lId of labelIds) {
          await tx.taskLabel.create({
            data: { taskId, labelId: lId }
          });
        }
      }

      await logActivity(tx, {
        projectId: existing.projectId,
        userId: req.user.id,
        action: 'TASK_UPDATED',
        details: `${req.user.name} updated "${existing.title}"`
      });

      return tx.task.findUnique({
        where: { id: taskId },
        include: {
          labels: { include: { label: true } },
          assignee: { select: { id: true, name: true, email: true, avatarColor: true } },
          creator: { select: { id: true, name: true, email: true, avatarColor: true } },
          column: { select: { id: true, name: true, position: true } }
        }
      });
    });

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
};

export const moveTask = async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    const { columnId, position } = req.body;

    const result = await taskService.moveTask(taskId, columnId, position, req.user);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const taskId = parseInt(req.params.id, 10);

    const task = await prisma.task.findUnique({
      where: { id: taskId }
    });

    if (!task) {
      return res.status(404).json({
        error: 'Not found',
        details: ['Task not found']
      });
    }

    // Role check: OWNER can delete any task. MEMBER can only delete tasks they created.
    const isOwner = req.membership.role === 'OWNER';
    const isCreator = task.createdById === req.user.id;

    if (!isOwner && !isCreator) {
      return res.status(403).json({
        error: 'Forbidden',
        details: ['Members can only delete tasks they created']
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.task.delete({
        where: { id: taskId }
      });

      // Shift subsequent task positions in the column down
      await tx.task.updateMany({
        where: {
          projectId: task.projectId,
          columnId: task.columnId,
          position: { gt: task.position }
        },
        data: {
          position: { decrement: 1 }
        }
      });

      await logActivity(tx, {
        projectId: task.projectId,
        userId: req.user.id,
        action: 'TASK_DELETED',
        details: `${req.user.name} deleted "${task.title}"`
      });
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
