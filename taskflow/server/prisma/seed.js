import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

if (process.env.NODE_ENV === 'production') {
  console.error('ERROR: Database seed script is restricted to local development and cannot run when NODE_ENV=production.');
  process.exit(1);
}

async function main() {
  console.log('Clearing existing data...');
  await prisma.refreshToken.deleteMany({});
  await prisma.comment.deleteMany({});
  await prisma.taskLabel.deleteMany({});
  await prisma.label.deleteMany({});
  await prisma.task.deleteMany({});
  await prisma.column.deleteMany({});
  await prisma.activity.deleteMany({});
  await prisma.projectMember.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('Seeding users...');
  const salt = await bcrypt.genSalt(10);
  const demoHash = await bcrypt.hash('demo1234', salt);
  const commonHash = await bcrypt.hash('password123', salt);

  const demoUser = await prisma.user.create({
    data: {
      name: 'Demo User',
      email: 'demo@taskflow.com',
      passwordHash: demoHash,
      avatarColor: '#3b82f6'
    }
  });

  const tushar = await prisma.user.create({
    data: {
      name: 'Tushar Saxena',
      email: 'tushar@taskflow.com',
      passwordHash: commonHash,
      avatarColor: '#10b981'
    }
  });

  const vishal = await prisma.user.create({
    data: {
      name: 'Vishal Sharma',
      email: 'vishal@taskflow.com',
      passwordHash: commonHash,
      avatarColor: '#f59e0b'
    }
  });

  const ronak = await prisma.user.create({
    data: {
      name: 'Ronak Patel',
      email: 'ronak@taskflow.com',
      passwordHash: commonHash,
      avatarColor: '#8b5cf6'
    }
  });

  const rishabh = await prisma.user.create({
    data: {
      name: 'Rishabh Dev Sharma',
      email: 'rishabh@taskflow.com',
      passwordHash: commonHash,
      avatarColor: '#ec4899'
    }
  });

  const nishant = await prisma.user.create({
    data: {
      name: 'Nishant Kumar',
      email: 'nishant@taskflow.com',
      passwordHash: commonHash,
      avatarColor: '#06b6d4'
    }
  });

  console.log('Seeding projects...');
  const project1 = await prisma.project.create({
    data: {
      name: 'TaskFlow Core Platform',
      description: 'Core web app architecture, backend REST APIs, and database migrations',
      members: {
        create: [
          { userId: demoUser.id, role: 'OWNER' },
          { userId: tushar.id, role: 'MEMBER' },
          { userId: vishal.id, role: 'MEMBER' },
          { userId: ronak.id, role: 'MEMBER' },
          { userId: rishabh.id, role: 'MEMBER' }
        ]
      }
    }
  });

  const project2 = await prisma.project.create({
    data: {
      name: 'Mobile PWA & Design System',
      description: 'Responsive layouts, offline shell, touch drag-and-drop, and Tailwind theming',
      members: {
        create: [
          { userId: demoUser.id, role: 'OWNER' },
          { userId: ronak.id, role: 'MEMBER' },
          { userId: nishant.id, role: 'MEMBER' },
          { userId: tushar.id, role: 'MEMBER' },
          { userId: rishabh.id, role: 'MEMBER' }
        ]
      }
    }
  });

  const project3 = await prisma.project.create({
    data: {
      name: 'AI Automation Suite',
      description: 'Groq LLM structured outputs, task parsing, breakdowns and weekly summaries',
      members: {
        create: [
          { userId: tushar.id, role: 'OWNER' },
          { userId: demoUser.id, role: 'MEMBER' },
          { userId: vishal.id, role: 'MEMBER' },
          { userId: ronak.id, role: 'MEMBER' },
          { userId: nishant.id, role: 'MEMBER' }
        ]
      }
    }
  });

  const projects = [project1, project2, project3];
  const allUsers = [demoUser, tushar, vishal, ronak, rishabh, nishant];

  const now = new Date();
  const pastWeek = (daysAgo) => new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  const futureDays = (daysAhead) => new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);

  const defaultColNames = ['To Do', 'In Progress', 'Review', 'Done'];
  const labelConfigs = [
    { name: 'Bug', color: '#ef4444' },
    { name: 'Feature', color: '#3b82f6' },
    { name: 'Docs', color: '#10b981' },
    { name: 'Design', color: '#8b5cf6' },
    { name: 'Urgent', color: '#f97316' }
  ];

  for (const project of projects) {
    console.log(`Setting up columns and labels for project: ${project.name}`);
    const cols = [];
    for (let i = 0; i < defaultColNames.length; i++) {
      const col = await prisma.column.create({
        data: {
          name: defaultColNames[i],
          position: i,
          projectId: project.id
        }
      });
      cols.push(col);
    }

    const labels = [];
    for (const lc of labelConfigs) {
      const lbl = await prisma.label.create({
        data: {
          name: lc.name,
          color: lc.color,
          projectId: project.id
        }
      });
      labels.push(lbl);
    }

    // Project members available
    const members = await prisma.projectMember.findMany({
      where: { projectId: project.id },
      include: { user: true }
    });
    const projectUsers = members.map(m => m.user);

    // Seed 20 tasks per project = 60 tasks
    const taskTitles = [
      { t: 'Implement JWT refresh token rotation', p: 'HIGH', colIdx: 3, daysDue: -2, desc: 'Keep refresh tokens hashed in PostgreSQL' },
      { t: 'Configure Helmet and CORS locked origin', p: 'MEDIUM', colIdx: 3, daysDue: -1, desc: 'Restrict origin to client URL only' },
      { t: 'Setup Prisma schema and relations', p: 'URGENT', colIdx: 3, daysDue: -4, desc: 'All 9 tables with cascading deletes' },
      { t: 'Build central error handler for Express', p: 'MEDIUM', colIdx: 3, daysDue: -3, desc: 'Strict error response format { error, details }' },
      { t: 'Create Kanban column drag-and-drop', p: 'HIGH', colIdx: 2, daysDue: 2, desc: 'Support optimistic updates with rollback' },
      { t: 'Design dark and light mode UI themes', p: 'LOW', colIdx: 2, daysDue: 3, desc: 'Follow Linear clean aesthetic' },
      { t: 'Write Groq client wrapper with 10s timeout', p: 'HIGH', colIdx: 1, daysDue: 1, desc: 'Strict JSON schema and zero retries in client' },
      { t: 'Add natural language Quick-Add parse endpoint', p: 'HIGH', colIdx: 1, daysDue: 4, desc: 'Convert typed sentence to task draft' },
      { t: 'Build task breakdown with AI goal splitting', p: 'MEDIUM', colIdx: 1, daysDue: 5, desc: 'Returns 4-8 subtasks for one-click add' },
      { t: 'Implement smart suggestion chips in task form', p: 'LOW', colIdx: 1, daysDue: -1, desc: 'Overdue task: suggest priority and labels' },
      { t: 'Create weekly status summary generator', p: 'MEDIUM', colIdx: 0, daysDue: 6, desc: 'Dashboard one-click AI report' },
      { t: 'Add role-based authorization middleware', p: 'URGENT', colIdx: 0, daysDue: -3, desc: 'Overdue task: check OWNER vs MEMBER permissions' },
      { t: 'Write Jest API test suite with Supertest', p: 'HIGH', colIdx: 0, daysDue: 7, desc: 'Verify 403 on every protected route' },
      { t: 'Setup Vitest and React Testing Library', p: 'MEDIUM', colIdx: 0, daysDue: 8, desc: 'Component tests for board and modals' },
      { t: 'Create k6 load test script for 20 VUs', p: 'LOW', colIdx: 0, daysDue: 10, desc: 'Assert p95 latency under 1000ms' },
      { t: 'Configure PWA manifest and service worker', p: 'MEDIUM', colIdx: 0, daysDue: 12, desc: 'Enable mobile installation and offline shell' },
      { t: 'Build Recharts dashboard widgets', p: 'HIGH', colIdx: 0, daysDue: 3, desc: 'Status donut, priority bar, workload chart' },
      { t: 'Fix column position clashing on rapid moves', p: 'URGENT', colIdx: 0, daysDue: -5, desc: 'Overdue critical bug fix' },
      { t: 'Add keyboard navigation "Move to..." menu', p: 'LOW', colIdx: 0, daysDue: 14, desc: 'WCAG AA accessibility requirement' },
      { t: 'Setup GitHub Actions CI pipeline', p: 'HIGH', colIdx: 0, daysDue: 9, desc: 'Lint, test, build and audit' }
    ];

    let taskIndex = 0;
    for (const tt of taskTitles) {
      const col = cols[tt.colIdx];
      const assignee = projectUsers[taskIndex % projectUsers.length];
      const creator = projectUsers[(taskIndex + 1) % projectUsers.length];
      const dueDate = tt.daysDue !== null ? (tt.daysDue < 0 ? pastWeek(Math.abs(tt.daysDue)) : futureDays(tt.daysDue)) : null;

      const createdTask = await prisma.task.create({
        data: {
          title: `[${project.name.split(' ')[0]}] ${tt.t}`,
          description: tt.desc,
          priority: tt.p,
          dueDate: dueDate,
          position: taskIndex % 5,
          columnId: col.id,
          projectId: project.id,
          assigneeId: assignee.id,
          createdById: creator.id,
          createdAt: pastWeek(7 - (taskIndex % 7))
        }
      });

      // Attach 1-2 labels
      const label1 = labels[taskIndex % labels.length];
      await prisma.taskLabel.create({
        data: {
          taskId: createdTask.id,
          labelId: label1.id
        }
      });
      if (taskIndex % 2 === 0) {
        const label2 = labels[(taskIndex + 2) % labels.length];
        await prisma.taskLabel.create({
          data: {
            taskId: createdTask.id,
            labelId: label2.id
          }
        });
      }

      // Attach comments on some tasks
      if (taskIndex % 3 === 0) {
        await prisma.comment.create({
          data: {
            text: `Working on this task according to specification. Will update soon.`,
            taskId: createdTask.id,
            userId: assignee.id,
            createdAt: pastWeek(2)
          }
        });
        await prisma.comment.create({
          data: {
            text: `Looks good, please make sure tests are added as well!`,
            taskId: createdTask.id,
            userId: creator.id,
            createdAt: pastWeek(1)
          }
        });
      }

      taskIndex++;
    }

    // Seed activity for the week
    const activityEvents = [
      { action: 'MEMBER_ADDED', details: `${projectUsers[0].name} added ${projectUsers[1].name} to the project`, days: 7, u: projectUsers[0] },
      { action: 'TASK_CREATED', details: `${projectUsers[1].name} created "[${project.name.split(' ')[0]}] Implement JWT refresh token rotation"`, days: 6, u: projectUsers[1] },
      { action: 'TASK_MOVED', details: `${projectUsers[1].name} moved task to In Progress`, days: 5, u: projectUsers[1] },
      { action: 'COMMENT_ADDED', details: `${projectUsers[2].name} commented on "[${project.name.split(' ')[0]}] Implement JWT refresh token rotation"`, days: 4, u: projectUsers[2] },
      { action: 'TASK_UPDATED', details: `${projectUsers[0].name} updated priority to HIGH`, days: 3, u: projectUsers[0] },
      { action: 'TASK_MOVED', details: `${projectUsers[1].name} moved task to Review`, days: 2, u: projectUsers[1] },
      { action: 'TASK_MOVED', details: `${projectUsers[0].name} moved task to Done`, days: 1, u: projectUsers[0] }
    ];

    for (const act of activityEvents) {
      await prisma.activity.create({
        data: {
          action: act.action,
          details: act.details,
          projectId: project.id,
          userId: act.u.id,
          createdAt: pastWeek(act.days)
        }
      });
    }
  }

  console.log('Seeding completed successfully!');
  console.log('Demo login: demo@taskflow.com / demo1234');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
