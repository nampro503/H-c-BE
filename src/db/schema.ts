import {
  bigint,
  boolean,
  date,
  integer,
  pgTable,
  serial,
  text,
  unique,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
});

// Quan hệ 1-nhiều: một user có nhiều category, một category có nhiều todo
export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    name: text("name").notNull(),
  },
  (t) => [unique("categories_user_name_unique").on(t.userId, t.name)],
);

export const todos = pgTable("todos", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  // Xóa category thì todo giữ lại, categoryId chuyển về null
  categoryId: integer("category_id").references(() => categories.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  completed: boolean("completed").notNull().default(false),
});

export const EMPLOYEE_STATUSES = ["active", "on_leave", "resigned"] as const;
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

// Dữ liệu dùng chung cho cả công ty (không thuộc về từng user)
export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(), // mã nhân viên, ví dụ NV001
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  department: text("department").notNull(),
  position: text("position").notNull(),
  salary: integer("salary").notNull(), // VNĐ / tháng
  status: text("status", { enum: EMPLOYEE_STATUSES }).notNull().default("active"),
  joinedAt: date("joined_at", { mode: "string" }).notNull(), // YYYY-MM-DD
});

export const refreshTokens = pgTable("refresh_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: bigint("expires_at", { mode: "number" }).notNull(), // epoch ms
});
