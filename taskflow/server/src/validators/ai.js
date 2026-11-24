import { z } from 'zod';

// ==================== REQUEST SCHEMAS ====================

export const parseTaskBodySchema = z.object({
  projectId: z.coerce.number().int().positive('Valid project ID is required'),
  text: z.string().min(1, 'Task text cannot be empty').max(500, 'Text cannot exceed 500 characters'),
  timezone: z.string().optional().default('UTC')
});

export const breakdownBodySchema = z.object({
  projectId: z.coerce.number().int().positive('Valid project ID is required'),
  goal: z.string().min(1, 'Goal cannot be empty').max(300, 'Goal cannot exceed 300 characters')
});

export const suggestBodySchema = z.object({
  projectId: z.coerce.number().int().positive('Valid project ID is required'),
  title: z.string().min(1, 'Title is required').max(2000, 'Title cannot exceed 2000 characters'),
  description: z.string().max(2000, 'Description cannot exceed 2000 characters').optional().nullable()
});

export const summaryBodySchema = z.object({
  projectId: z.coerce.number().int().positive('Valid project ID is required')
});

// ==================== RESPONSE (GUARD) SCHEMAS ====================

export const zodTaskDraft = z.object({
  title: z.string().min(1, 'Title cannot be empty'),
  description: z.string().nullable().optional().default(null),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  assigneeName: z.string().nullable().optional().default(null),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').nullable().optional().default(null),
  labels: z.array(z.string()).default([])
});

export const zodBreakdown = z.object({
  subtasks: z.array(
    z.object({
      title: z.string().min(1, 'Subtask title cannot be empty'),
      description: z.string().default(''),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM')
    })
  )
    .min(4, 'Breakdown must contain at least 4 subtasks')
    .max(8, 'Breakdown cannot contain more than 8 subtasks')
    .transform((items) => {
      // Remove duplicate titles, preserving order
      const seen = new Set();
      return items.filter((item) => {
        const lower = item.title.trim().toLowerCase();
        if (seen.has(lower)) return false;
        seen.add(lower);
        return true;
      });
    })
});

export const zodSuggest = z.object({
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  labels: z.array(z.string()).max(3, 'At most 3 labels allowed').default([]),
  reason: z.string().default('')
});

export const zodSummary = z.object({
  headline: z.string().min(1),
  done: z.array(
    z.object({
      taskId: z.number().int(),
      text: z.string().min(1)
    })
  ).default([]),
  inProgress: z.array(
    z.object({
      taskId: z.number().int(),
      text: z.string().min(1)
    })
  ).default([]),
  overdue: z.array(
    z.object({
      taskId: z.number().int(),
      text: z.string().min(1)
    })
  ).default([]),
  risks: z.array(
    z.object({
      taskId: z.number().int().nullable().optional().default(null),
      text: z.string().min(1)
    })
  ).default([]),
  nextSteps: z.array(z.string().min(1)).min(1, 'At least 1 next step required').max(5)
});
