import { z } from 'zod';

export const PriorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const createTaskSchema = z.object({
  title: z.string().min(1, 'Task title is required').max(255, 'Task title cannot exceed 255 characters'),
  description: z.string().optional().nullable(),
  priority: PriorityEnum.optional().default('MEDIUM'),
  dueDate: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional().nullable(),
  columnId: z.coerce.number().int().positive('Valid column ID is required'),
  assigneeId: z.coerce.number().int().positive().optional().nullable(),
  labelIds: z.array(z.coerce.number().int().positive()).optional()
});

export const updateTaskSchema = z.object({
  title: z.string().min(1, 'Task title is required').max(255, 'Task title cannot exceed 255 characters').optional(),
  description: z.string().optional().nullable(),
  priority: PriorityEnum.optional(),
  dueDate: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional().nullable(),
  columnId: z.coerce.number().int().positive().optional(),
  assigneeId: z.coerce.number().int().positive().optional().nullable(),
  labelIds: z.array(z.coerce.number().int().positive()).optional()
});

export const moveTaskSchema = z.object({
  columnId: z.coerce.number().int().positive('Target column ID is required'),
  position: z.coerce.number().int().min(0, 'Position must be 0 or greater')
});

export const bulkCreateTaskSchema = z.object({
  columnId: z.coerce.number().int().positive().optional(),
  goalLabel: z.string().max(50).optional(),
  tasks: z.array(
    z.object({
      title: z.string().min(1, 'Task title is required').max(255),
      description: z.string().optional().nullable(),
      priority: PriorityEnum.optional().default('MEDIUM'),
      dueDate: z.string().optional().nullable(),
      assigneeId: z.coerce.number().int().positive().optional().nullable(),
      labelIds: z.array(z.coerce.number().int().positive()).optional()
    })
  ).min(1, 'At least one task must be provided')
});

export const listTasksQuerySchema = z.object({
  search: z.string().optional(),
  priority: PriorityEnum.optional(),
  assigneeId: z.string().optional(),
  label: z.string().optional(),
  sortBy: z.enum(['createdAt', 'dueDate', 'priority', 'position', 'title']).optional().default('position'),
  order: z.enum(['asc', 'desc']).optional().default('asc')
});
