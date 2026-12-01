import { prisma } from '../config/prisma.js';
import { config } from '../config/index.js';
import { getGroqClient } from '../ai/groqClient.js';
import * as contextBuilder from '../ai/contextBuilder.js';
import { executeWithGuard } from '../ai/outputGuard.js';
import { parseTaskPrompt } from '../ai/prompts/parseTask.v2.js';
import { breakdownPrompt } from '../ai/prompts/breakdown.v1.js';
import { suggestPrompt } from '../ai/prompts/suggest.v1.js';
import { summaryPrompt } from '../ai/prompts/summary.v1.js';
import { taskDraftSchema } from '../ai/schemas/taskDraftSchema.js';
import { breakdownSchema } from '../ai/schemas/breakdownSchema.js';
import { suggestSchema } from '../ai/schemas/suggestSchema.js';
import { summarySchema } from '../ai/schemas/summarySchema.js';
import { zodTaskDraft, zodBreakdown, zodSuggest, zodSummary } from '../validators/ai.js';

const checkAiEnabled = () => {
  if (!config.ai.enabled || (!config.ai.apiKey && process.env.NODE_ENV !== 'test')) {
    const err = new Error('AI features are currently disabled');
    err.status = 503;
    err.error = 'AI unavailable';
    err.details = ['AI features are currently disabled'];
    throw err;
  }
};

export const parseTask = async (req, res, next) => {
  try {
    checkAiEnabled();

    const { projectId, text, timezone = 'UTC' } = req.body;

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: { include: { user: true } },
        labels: true,
        columns: true
      }
    });

    if (!project) {
      return res.status(404).json({ error: 'Not found', details: ['Project not found'] });
    }

    const memberNames = project.members.map(m => m.user.name);
    const labelNames = project.labels.map(l => l.name);
    const columnNames = project.columns.map(c => c.name);
    const today = new Date().toISOString().split('T')[0];

    const promptContext = contextBuilder.buildParseTaskContext({
      text,
      memberNames,
      labelNames,
      columnNames,
      today,
      timezone
    });

    const groq = getGroqClient(10000);

    const result = await executeWithGuard({
      callModel: async () => {
        const completion = await groq.chat.completions.create({
          model: config.ai.model,
          temperature: 0.2,
          messages: [
            { role: 'system', content: parseTaskPrompt.system },
            { role: 'user', content: promptContext }
          ],
          response_format: {
            type: 'json_schema',
            json_schema: {
              name: 'task_draft',
              strict: true,
              schema: taskDraftSchema(labelNames)
            }
          }
        });
        return completion.choices[0].message.content;
      },
      zodSchema: zodTaskDraft
    });

    const draft = result.data;
    const warnings = [];
    let matchedAssigneeId = null;

    if (draft.assigneeName) {
      const matched = project.members.find(
        m => m.user.name.toLowerCase() === draft.assigneeName.trim().toLowerCase()
      );
      if (matched) {
        matchedAssigneeId = matched.user.id;
        draft.assigneeName = matched.user.name;
      } else {
        warnings.push(`"${draft.assigneeName}" is not a member of this project`);
        draft.assigneeName = null;
      }
    }

    res.status(200).json({
      draft: {
        ...draft,
        assigneeId: matchedAssigneeId
      },
      warnings
    });
  } catch (err) {
    next(err);
  }
};

export const breakdown = async (req, res, next) => {
  try {
    checkAiEnabled();

    const { projectId, goal } = req.body;

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        columns: true,
        labels: true
      }
    });

    if (!project) {
      return res.status(404).json({ error: 'Not found', details: ['Project not found'] });
    }

    const columnNames = project.columns.map(c => c.name);
    const labelNames = project.labels.map(l => l.name);

    const promptContext = contextBuilder.buildBreakdownContext({
      goal,
      columnNames,
      labelNames
    });

    const groq = getGroqClient(10000);

    const result = await executeWithGuard({
      callModel: async () => {
        const completion = await groq.chat.completions.create({
          model: config.ai.model,
          temperature: 0.4,
          messages: [
            { role: 'system', content: breakdownPrompt.system },
            { role: 'user', content: promptContext }
          ],
          response_format: {
            type: 'json_schema',
            json_schema: {
              name: 'task_breakdown',
              strict: true,
              schema: breakdownSchema()
            }
          }
        });
        return completion.choices[0].message.content;
      },
      zodSchema: zodBreakdown
    });

    res.status(200).json({
      draft: result.data,
      meta: {
        model: config.ai.model,
        promptVersion: breakdownPrompt.version,
        attempts: result.attempts
      }
    });
  } catch (err) {
    next(err);
  }
};

export const suggest = async (req, res, next) => {
  try {
    checkAiEnabled();

    const { projectId, title, description } = req.body;

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { labels: true }
    });

    if (!project) {
      return res.status(404).json({ error: 'Not found', details: ['Project not found'] });
    }

    const labelNames = project.labels.map(l => l.name);

    const promptContext = contextBuilder.buildSuggestContext({
      title,
      description: description || '',
      labelNames
    });

    const groq = getGroqClient(10000);

    const result = await executeWithGuard({
      callModel: async () => {
        const completion = await groq.chat.completions.create({
          model: config.ai.model,
          temperature: 0.2,
          messages: [
            { role: 'system', content: suggestPrompt.system },
            { role: 'user', content: promptContext }
          ],
          response_format: {
            type: 'json_schema',
            json_schema: {
              name: 'smart_suggestions',
              strict: true,
              schema: suggestSchema(labelNames)
            }
          }
        });
        return completion.choices[0].message.content;
      },
      zodSchema: zodSuggest
    });

    res.status(200).json(result.data);
  } catch (err) {
    next(err);
  }
};

export const summary = async (req, res, next) => {
  try {
    checkAiEnabled();

    const { projectId } = req.body;

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        columns: true,
        tasks: {
          include: {
            column: true,
            assignee: { select: { id: true, name: true } }
          }
        },
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 50
        }
      }
    });

    if (!project) {
      return res.status(404).json({ error: 'Not found', details: ['Project not found'] });
    }

    const doneCol = project.columns.find(c => c.name.toLowerCase() === 'done');
    const doneColId = doneCol ? doneCol.id : null;
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Compute facts
    const doneTasks = project.tasks
      .filter(t => t.columnId === doneColId && t.createdAt >= sevenDaysAgo)
      .map(t => ({ taskId: t.id, title: t.title, assignee: t.assignee?.name || 'Unassigned' }));

    const inProgressTasks = project.tasks
      .filter(t => t.columnId !== doneColId)
      .map(t => ({ taskId: t.id, title: t.title, status: t.column.name, assignee: t.assignee?.name || 'Unassigned' }));

    const overdueTasks = project.tasks
      .filter(t => t.dueDate && t.dueDate < now && t.columnId !== doneColId)
      .map(t => ({ taskId: t.id, title: t.title, dueDate: t.dueDate.toISOString().split('T')[0], assignee: t.assignee?.name || 'Unassigned' }));

    const unassignedTasks = project.tasks
      .filter(t => !t.assigneeId && t.columnId !== doneColId)
      .map(t => ({ taskId: t.id, title: t.title, status: t.column.name }));

    const taskFacts = {
      totalTasks: project.tasks.length,
      doneLast7Days: doneTasks,
      inProgress: inProgressTasks,
      overdue: overdueTasks,
      unassigned: unassignedTasks
    };

    const activityLines = project.activities.map(
      a => `[${a.createdAt.toISOString().split('T')[0]}] ${a.details}`
    );

    const promptContext = contextBuilder.buildSummaryContext({
      taskFacts,
      activityLines
    });

    // Valid real task IDs strictly in this project
    const validTaskIds = new Set(project.tasks.map(t => t.id));

    const groq = getGroqClient(20000);

    const result = await executeWithGuard({
      callModel: async () => {
        const completion = await groq.chat.completions.create({
          model: config.ai.modelSummary || config.ai.model,
          temperature: 0.2,
          messages: [
            { role: 'system', content: summaryPrompt.system },
            { role: 'user', content: promptContext }
          ],
          response_format: {
            type: 'json_schema',
            json_schema: {
              name: 'project_weekly_summary',
              strict: true,
              schema: summarySchema()
            }
          }
        });
        return completion.choices[0].message.content;
      },
      zodSchema: zodSummary
    });

    const rawSummary = result.data;

    // Filter items to guarantee NO hallucinatory or foreign task IDs reach the response
    const filteredSummary = {
      headline: rawSummary.headline,
      done: rawSummary.done.filter(item => validTaskIds.has(item.taskId)),
      inProgress: rawSummary.inProgress.filter(item => validTaskIds.has(item.taskId)),
      overdue: rawSummary.overdue.filter(item => validTaskIds.has(item.taskId)),
      risks: rawSummary.risks.filter(
        item => item.taskId === null || validTaskIds.has(item.taskId)
      ),
      nextSteps: rawSummary.nextSteps
    };

    res.status(200).json(filteredSummary);
  } catch (err) {
    next(err);
  }
};
