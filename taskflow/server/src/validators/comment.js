import { z } from 'zod';

export const createCommentSchema = z.object({
  text: z.string().min(1, 'Comment text cannot be empty').max(2000, 'Comment text cannot exceed 2000 characters')
});

export const createLabelSchema = z.object({
  name: z.string().min(1, 'Label name is required').max(50, 'Label name cannot exceed 50 characters'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex code (e.g. #3b82f6)')
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20)
});
