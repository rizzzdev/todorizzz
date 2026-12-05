import { z } from 'zod';

export const taskQuadrantSchema = z.enum(['DO_FIRST', 'SCHEDULE', 'DELEGATE', 'ELIMINATE']);
export const taskStatusSchema = z.enum(['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED']);

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Judul tugas wajib diisi').max(255, 'Judul maksimal 255 karakter'),
  description: z.string().trim().nullable().optional(),
  quadrant: taskQuadrantSchema.default('DO_FIRST'),
  dueDate: z.union([z.string(), z.date()]).nullable().optional()
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1, 'Judul tugas wajib diisi').max(255, 'Judul maksimal 255 karakter').optional(),
  description: z.string().trim().nullable().optional(),
  quadrant: taskQuadrantSchema.optional(),
  status: taskStatusSchema.optional(),
  dueDate: z.union([z.string(), z.date()]).nullable().optional(),
  completedAt: z.union([z.string(), z.date()]).nullable().optional(),
  sortOrder: z.number().int().optional()
});

export const moveQuadrantSchema = z.object({
  quadrant: taskQuadrantSchema
});
