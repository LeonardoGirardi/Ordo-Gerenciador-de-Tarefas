import { z } from 'zod';
import { TASK_STATUSES } from './tasks.types';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), 'Date is not a real date');

// A closed set, enforced here and again by a CHECK constraint in the database.
const statusSchema = z.enum(TASK_STATUSES);

export const createTaskSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  description: z.string().trim().max(2000).default(''),
  status: statusSchema.default('todo'),
  dueDate: isoDate,
});

/** Every field optional, but at least one required: a no-op PATCH is a bug. */
export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140).optional(),
    description: z.string().trim().max(2000).optional(),
    status: statusSchema.optional(),
    dueDate: isoDate.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  });

export const listTasksQuerySchema = z.object({
  date: isoDate.optional(),
  status: statusSchema.optional(),
  search: z.string().trim().max(140).optional(),
});

export const taskIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Task id must be a positive integer'),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
