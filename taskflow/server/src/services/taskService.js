import { prisma } from '../config/prisma.js';
import { logActivity } from './activityService.js';

export const moveTask = async (taskId, targetColumnId, newPosition, user) => {
  return prisma.$transaction(async (tx) => {
    // 1. Fetch the target task
    const task = await tx.task.findUnique({
      where: { id: taskId },
      include: { column: true }
    });

    if (!task) {
      const err = new Error('Task not found');
      err.status = 404;
      throw err;
    }

    const sourceColumnId = task.columnId;
    const oldPosition = task.position;
    const projectId = task.projectId;

    // 2. Fetch the target column to ensure it belongs to the same project
    const targetColumn = await tx.column.findUnique({
      where: { id: targetColumnId }
    });

    if (!targetColumn || targetColumn.projectId !== projectId) {
      const err = new Error('Target column not found in this project');
      err.status = 400;
      throw err;
    }

    // 3. Move logic
    if (sourceColumnId === targetColumnId) {
      if (newPosition === oldPosition) {
        return task;
      }

      if (newPosition > oldPosition) {
        // Shift items between oldPosition + 1 and newPosition down by 1
        await tx.task.updateMany({
          where: {
            projectId,
            columnId: sourceColumnId,
            position: {
              gt: oldPosition,
              lte: newPosition
            }
          },
          data: {
            position: { decrement: 1 }
          }
        });
      } else {
        // Shift items between newPosition and oldPosition - 1 up by 1
        await tx.task.updateMany({
          where: {
            projectId,
            columnId: sourceColumnId,
            position: {
              gte: newPosition,
              lt: oldPosition
            }
          },
          data: {
            position: { increment: 1 }
          }
        });
      }
    } else {
      // Inter-column move:
      // Shift down remaining items in source column
      await tx.task.updateMany({
        where: {
          projectId,
          columnId: sourceColumnId,
          position: { gt: oldPosition }
        },
        data: {
          position: { decrement: 1 }
        }
      });

      // Make space in target column
      await tx.task.updateMany({
        where: {
          projectId,
          columnId: targetColumnId,
          position: { gte: newPosition }
        },
        data: {
          position: { increment: 1 }
        }
      });
    }

    // 4. Update the task itself
    const updatedTask = await tx.task.update({
      where: { id: taskId },
      data: {
        columnId: targetColumnId,
        position: newPosition
      },
      include: {
        labels: { include: { label: true } },
        assignee: { select: { id: true, name: true, email: true, avatarColor: true } }
      }
    });

    // 5. Append TASK_MOVED entry to the project activity log
    await logActivity(tx, {
      projectId,
      userId: user.id,
      action: 'TASK_MOVED',
      details: `${user.name} moved "${task.title}" to ${targetColumn.name}`
    });

    return updatedTask;
  });
};
