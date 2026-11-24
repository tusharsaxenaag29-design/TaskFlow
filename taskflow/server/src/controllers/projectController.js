import { prisma } from '../config/prisma.js';
import { logActivity } from '../services/activityService.js';

export const listProjects = async (req, res, next) => {
  try {
    const memberships = await prisma.projectMember.findMany({
      where: { userId: req.user.id },
      include: {
        project: {
          include: {
            columns: { orderBy: { position: 'asc' } },
            _count: {
              select: { members: true, tasks: true }
            }
          }
        }
      },
      orderBy: { project: { createdAt: 'desc' } }
    });

    const projects = memberships.map(m => ({
      ...m.project,
      role: m.role
    }));

    res.status(200).json(projects);
  } catch (err) {
    next(err);
  }
};

export const createProject = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create project
      const project = await tx.project.create({
        data: {
          name,
          description: description || null
        }
      });

      // 2. Add creator as OWNER
      await tx.projectMember.create({
        data: {
          userId: req.user.id,
          projectId: project.id,
          role: 'OWNER'
        }
      });

      // 3. Create default 4 columns: To Do, In Progress, Review, Done
      const defaultCols = ['To Do', 'In Progress', 'Review', 'Done'];
      for (let i = 0; i < defaultCols.length; i++) {
        await tx.column.create({
          data: {
            name: defaultCols[i],
            position: i,
            projectId: project.id
          }
        });
      }

      // 4. Create default labels
      const defaultLabels = [
        { name: 'Bug', color: '#ef4444' },
        { name: 'Feature', color: '#3b82f6' },
        { name: 'Docs', color: '#10b981' },
        { name: 'Design', color: '#8b5cf6' },
        { name: 'Urgent', color: '#f97316' }
      ];
      for (const lbl of defaultLabels) {
        await tx.label.create({
          data: {
            name: lbl.name,
            color: lbl.color,
            projectId: project.id
          }
        });
      }

      // 5. Log activity
      await logActivity(tx, {
        projectId: project.id,
        userId: req.user.id,
        action: 'MEMBER_ADDED',
        details: `${req.user.name} created the project`
      });

      return tx.project.findUnique({
        where: { id: project.id },
        include: {
          columns: { orderBy: { position: 'asc' } },
          labels: true,
          members: {
            include: {
              user: { select: { id: true, name: true, email: true, avatarColor: true } }
            }
          }
        }
      });
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

export const getProject = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        columns: {
          orderBy: { position: 'asc' },
          include: {
            tasks: {
              orderBy: { position: 'asc' },
              include: {
                labels: { include: { label: true } },
                assignee: { select: { id: true, name: true, email: true, avatarColor: true } }
              }
            }
          }
        },
        labels: true,
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarColor: true } }
          }
        }
      }
    });

    if (!project) {
      return res.status(404).json({
        error: 'Not found',
        details: ['Project not found']
      });
    }

    res.status(200).json(project);
  } catch (err) {
    next(err);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const { name, description } = req.body;

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(description !== undefined ? { description } : {})
      }
    });

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);

    // Cascades to all columns, tasks, labels, comments, activity log via schema Prisma relations
    await prisma.project.delete({
      where: { id: projectId }
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

export const addMember = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const { email } = req.body;

    const userToAdd = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!userToAdd) {
      return res.status(404).json({
        error: 'Not found',
        details: ['User with this email not found']
      });
    }

    const existingMember = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId: userToAdd.id,
          projectId
        }
      }
    });

    if (existingMember) {
      return res.status(409).json({
        error: 'Conflict',
        details: ['User is already a member of this project']
      });
    }

    const member = await prisma.$transaction(async (tx) => {
      const newMember = await tx.projectMember.create({
        data: {
          userId: userToAdd.id,
          projectId,
          role: 'MEMBER'
        },
        include: {
          user: { select: { id: true, name: true, email: true, avatarColor: true } }
        }
      });

      await logActivity(tx, {
        projectId,
        userId: req.user.id,
        action: 'MEMBER_ADDED',
        details: `${req.user.name} added ${userToAdd.name} to the project`
      });

      return newMember;
    });

    res.status(201).json(member);
  } catch (err) {
    next(err);
  }
};

export const removeMember = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.id, 10);
    const targetUserId = parseInt(req.params.userId, 10);

    const membership = await prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId: targetUserId,
          projectId
        }
      },
      include: { user: true }
    });

    if (!membership) {
      return res.status(404).json({
        error: 'Not found',
        details: ['User is not a member of this project']
      });
    }

    await prisma.$transaction(async (tx) => {
      // 1. Remove membership
      await tx.projectMember.delete({
        where: {
          userId_projectId: {
            userId: targetUserId,
            projectId
          }
        }
      });

      // 2. Unassign all their tasks in this project
      await tx.task.updateMany({
        where: {
          projectId,
          assigneeId: targetUserId
        },
        data: {
          assigneeId: null
        }
      });

      // 3. Log activity
      await logActivity(tx, {
        projectId,
        userId: req.user.id,
        action: 'MEMBER_REMOVED',
        details: `${req.user.name} removed ${membership.user.name} from the project`
      });
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
