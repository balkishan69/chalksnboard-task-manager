import mongoose from 'mongoose';
import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';

const isoDateString = z
  .string({ required_error: 'Due date is required' })
  .trim()
  .min(1, 'Due date is required')
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Due date must be a valid date',
  })
  .transform((val) => new Date(val));

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(1, 'Task title cannot be empty')
    .max(120, 'Task title cannot exceed 120 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters')
    .optional()
    .default(''),
  priority: z.enum(TASK_PRIORITIES, {
    errorMap: () => ({ message: 'Priority must be Low, Medium, or High' }),
  }).default('Medium'),
  status: z.enum(TASK_STATUSES, {
    errorMap: () => ({ message: 'Status must be Pending, In Progress, or Completed' }),
  }).default('Pending'),
  dueDate: isoDateString,
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Task title cannot be empty')
      .max(120, 'Task title cannot exceed 120 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, 'Description cannot exceed 2000 characters')
      .optional(),
    priority: z.enum(TASK_PRIORITIES, {
      errorMap: () => ({ message: 'Priority must be Low, Medium, or High' }),
    }).optional(),
    status: z.enum(TASK_STATUSES, {
      errorMap: () => ({ message: 'Status must be Pending, In Progress, or Completed' }),
    }).optional(),
    dueDate: isoDateString.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const taskIdParamSchema = z.object({
  id: z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Invalid task ID format',
  }),
});

export const listTasksQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(['All', ...TASK_STATUSES]).optional(),
  priority: z.enum(['All', ...TASK_PRIORITIES]).optional(),
  overdue: z.enum(['true', 'false']).optional(),
  sort: z.enum(['dueDate', 'createdAt', 'updatedAt', 'priority', 'title']).optional().default('dueDate'),
  order: z.enum(['asc', 'desc']).optional().default('asc'),
});
