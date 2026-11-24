import { prisma } from '../config/prisma.js';

export const getProjectStats = async (projectId) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      columns: { orderBy: { position: 'asc' } },
      members: { include: { user: true } }
    }
  });

  if (!project) {
    const err = new Error('Project not found');
    err.status = 404;
    throw err;
  }

  // Identify "Done" column (case-insensitive)
  const doneColumn = project.columns.find(c => c.name.toLowerCase() === 'done');
  const doneColumnId = doneColumn ? doneColumn.id : null;

  // 1. Tasks by status (column)
  const tasksByColumnGroup = await prisma.task.groupBy({
    by: ['columnId'],
    where: { projectId },
    _count: { id: true }
  });

  const tasksByStatus = project.columns.map(col => {
    const found = tasksByColumnGroup.find(g => g.columnId === col.id);
    return {
      columnId: col.id,
      name: col.name,
      count: found ? found._count.id : 0
    };
  });

  // 2. Tasks by priority
  const tasksByPriorityGroup = await prisma.task.groupBy({
    by: ['priority'],
    where: { projectId },
    _count: { id: true }
  });

  const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  const tasksByPriority = priorities.map(priority => {
    const found = tasksByPriorityGroup.find(g => g.priority === priority);
    return {
      priority,
      count: found ? found._count.id : 0
    };
  });

  // 3. Workload per member (open tasks only, i.e. not in Done column)
  const openTaskWhere = {
    projectId,
    ...(doneColumnId ? { columnId: { not: doneColumnId } } : {})
  };

  const tasksByAssigneeGroup = await prisma.task.groupBy({
    by: ['assigneeId'],
    where: openTaskWhere,
    _count: { id: true }
  });

  const workloadPerMember = project.members.map(m => {
    const found = tasksByAssigneeGroup.find(g => g.assigneeId === m.user.id);
    return {
      userId: m.user.id,
      name: m.user.name,
      email: m.user.email,
      avatarColor: m.user.avatarColor,
      openTasks: found ? found._count.id : 0
    };
  });

  const unassignedGroup = tasksByAssigneeGroup.find(g => g.assigneeId === null);
  const unassignedOpenTasks = unassignedGroup ? unassignedGroup._count.id : 0;

  // 4. Overdue tasks (dueDate < now and not in Done column)
  const now = new Date();
  const overdueTasks = await prisma.task.findMany({
    where: {
      projectId,
      dueDate: { lt: now },
      ...(doneColumnId ? { columnId: { not: doneColumnId } } : {})
    },
    orderBy: { dueDate: 'asc' },
    select: {
      id: true,
      title: true,
      priority: true,
      dueDate: true,
      column: { select: { id: true, name: true } },
      assignee: { select: { id: true, name: true, avatarColor: true } }
    }
  });

  return {
    tasksByStatus,
    tasksByPriority,
    workloadPerMember,
    unassignedOpenTasks,
    overdueCount: overdueTasks.length,
    overdueTasks
  };
};
