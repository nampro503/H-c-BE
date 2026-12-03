import { z } from "zod";

export const idParamSchema = z.object({ id: z.coerce.number().int().positive() });

const categoryId = z.number().int().positive().nullable();

export const createTodoSchema = z.object({
  title: z.string().trim().min(1),
  categoryId: categoryId.optional(),
});

export const updateTodoSchema = z.object({
  title: z.string().trim().min(1).optional(),
  completed: z.boolean().optional(),
  categoryId: categoryId.optional(), // null = bỏ danh mục
});

export const listQuerySchema = z.object({
  completed: z.enum(["true", "false"]).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const createCategorySchema = z.object({ name: z.string().trim().min(1).max(50) });

export const authSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

export const refreshSchema = z.object({ refreshToken: z.string().min(1) });
