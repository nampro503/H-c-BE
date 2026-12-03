import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "../db";
import { employees } from "../db/schema";

const SORTABLE = {
  code: employees.code,
  fullName: employees.fullName,
  department: employees.department,
  salary: employees.salary,
  joinedAt: employees.joinedAt,
  status: employees.status,
} as const;

export type EmployeeSortKey = keyof typeof SORTABLE;
export const employeeSortKeys = Object.keys(SORTABLE) as [EmployeeSortKey, ...EmployeeSortKey[]];

const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");

export async function list(opts: {
  search?: string;
  department?: string;
  status?: "active" | "on_leave" | "resigned";
  sortBy: EmployeeSortKey;
  sortOrder: "asc" | "desc";
  page: number;
  limit: number;
}) {
  const pattern = opts.search ? `%${escapeLike(opts.search)}%` : undefined;
  const where = and(
    pattern
      ? or(
          ilike(employees.fullName, pattern),
          ilike(employees.email, pattern),
          ilike(employees.code, pattern),
          ilike(employees.phone, pattern),
        )
      : undefined,
    opts.department ? eq(employees.department, opts.department) : undefined,
    opts.status ? eq(employees.status, opts.status) : undefined,
  );

  const sortColumn = SORTABLE[opts.sortBy];
  const direction = opts.sortOrder === "asc" ? asc : desc;

  const [{ total }] = await db.select({ total: count() }).from(employees).where(where);
  const data = await db
    .select()
    .from(employees)
    .where(where)
    // id làm khóa phụ để thứ tự ổn định khi nhiều dòng cùng giá trị sắp xếp
    .orderBy(direction(sortColumn), asc(employees.id))
    .limit(opts.limit)
    .offset((opts.page - 1) * opts.limit);

  return { data, page: opts.page, limit: opts.limit, total };
}

// Số liệu tổng quan cho các thẻ thống kê (không phụ thuộc bộ lọc)
export async function stats() {
  const [row] = await db
    .select({
      total: count(),
      active: sql<number>`count(*) filter (where ${employees.status} = 'active')`.mapWith(Number),
      onLeave: sql<number>`count(*) filter (where ${employees.status} = 'on_leave')`.mapWith(Number),
      resigned: sql<number>`count(*) filter (where ${employees.status} = 'resigned')`.mapWith(Number),
      avgSalary: sql<number>`coalesce(round(avg(${employees.salary})), 0)`.mapWith(Number),
    })
    .from(employees);

  const departments = await db
    .selectDistinct({ name: employees.department })
    .from(employees)
    .orderBy(employees.department);

  return { ...row, departments: departments.map((d) => d.name) };
}
