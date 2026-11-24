import { z } from 'zod';

export const createColumnSchema = z.object({
  name: z.string().min(1, 'Column name is required').max(50, 'Column name cannot exceed 50 characters')
});

export const updateColumnSchema = z.object({
  name: z.string().min(1, 'Column name is required').max(50, 'Column name cannot exceed 50 characters').optional(),
  position: z.coerce.number().int().min(0, 'Position must be a non-negative integer').optional()
});
