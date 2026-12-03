import { z } from "zod";
import { EMPLOYEE_STATUSES } from "../db/schema";
import { employeeSortKeys } from "../services/employee.service";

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

export const employeeListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  department: z.string().trim().max(50).optional(),
  status: z.enum(EMPLOYEE_STATUSES).optional(),
  sortBy: z.enum(employeeSortKeys).default("code"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày phải có dạng YYYY-MM-DD")
  .refine((v) => new Date(v).toISOString().slice(0, 10) === v, "Ngày không hợp lệ");

export const createEmployeeSchema = z.object({
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự").max(100),
  email: z.string().trim().toLowerCase().pipe(z.email("Email không đúng định dạng")),
  phone: z.string().trim().regex(/^(0|\+84)\d{9}$/, "Số điện thoại không hợp lệ"),
  department: z.string().trim().min(1, "Vui lòng nhập phòng ban").max(50),
  position: z.string().trim().min(1, "Vui lòng nhập chức vụ").max(100),
  salary: z.number().int().min(0).max(1_000_000_000),
  status: z.enum(EMPLOYEE_STATUSES).default("active"),
  joinedAt: isoDate,
});

export const createCategorySchema = z.object({ name: z.string().trim().min(1).max(50) });

export const authSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

export const refreshSchema = z.object({ refreshToken: z.string().min(1) });
