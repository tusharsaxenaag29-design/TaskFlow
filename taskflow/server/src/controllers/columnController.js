import { prisma } from '../config/prisma.js';

export const createColumn = async (req, res, next) => {
  try {
    const projectId = req.projectId;
    const { name } = req.body;

    const lastCol = await prisma.column.findFirst({
      where: { projectId },
      orderBy: { position: 'desc' }
    });

    const nextPosition = lastCol ? lastCol.position + 1 : 0;

    const column = await prisma.column.create({
      data: {
        name,
        position: nextPosition,
        projectId
      }
    });

    res.status(201).json(column);
  } catch (err) {
    next(err);
  }
};

export const updateColumn = async (req, res, next) => {
  try {
    const columnId = parseInt(req.params.id, 10);
    const { name, position } = req.body;

    const column = await prisma.column.findUnique({
      where: { id: columnId }
    });

    if (!column) {
      return res.status(404).json({
        error: 'Not found',
        details: ['Column not found']
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (position !== undefined && position !== column.position) {
        const oldPos = column.position;
        const newPos = position;

        if (newPos > oldPos) {
          await tx.column.updateMany({
            where: {
              projectId: column.projectId,
              position: { gt: oldPos, lte: newPos }
            },
            data: { position: { decrement: 1 } }
          });
        } else {
          await tx.column.updateMany({
            where: {
              projectId: column.projectId,
              position: { gte: newPos, lt: oldPos }
            },
            data: { position: { increment: 1 } }
          });
        }
      }

      return tx.column.update({
        where: { id: columnId },
        data: {
          ...(name ? { name } : {}),
          ...(position !== undefined ? { position } : {})
        }
      });
    });

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
};

export const deleteColumn = async (req, res, next) => {
  try {
    const columnId = parseInt(req.params.id, 10);

    const column = await prisma.column.findUnique({
      where: { id: columnId },
      include: {
        _count: {
          select: { tasks: true }
        }
      }
    });

    if (!column) {
      return res.status(404).json({
        error: 'Not found',
        details: ['Column not found']
      });
    }

    if (column._count.tasks > 0) {
      return res.status(400).json({
        error: 'Validation failed',
        details: ['Cannot delete column that contains tasks. Move or delete tasks first.']
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.column.delete({
        where: { id: columnId }
      });

      // Shift subsequent column positions down
      await tx.column.updateMany({
        where: {
          projectId: column.projectId,
          position: { gt: column.position }
        },
        data: {
          position: { decrement: 1 }
        }
      });
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
