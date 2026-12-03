import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "../db";
import { employees } from "../db/schema";
import { HttpError } from "../errors";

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

export async function getById(id: number) {
  const [row] = await db.select().from(employees).where(eq(employees.id, id));
  if (!row) throw new HttpError(404, "Không tìm thấy nhân viên");
  return row;
}

type NewEmployee = Omit<typeof employees.$inferInsert, "id" | "code">;

// Lỗi vi phạm ràng buộc UNIQUE của Postgres (mã 23505). Drizzle bọc lỗi gốc trong `cause`
function uniqueViolation(err: unknown): string | undefined {
  const e = err as { code?: string; constraint?: string; cause?: { code?: string; constraint?: string } };
  const src = e?.cause?.code === "23505" ? e.cause : e?.code === "23505" ? e : undefined;
  return src ? (src.constraint ?? "unique") : undefined;
}

export async function create(input: NewEmployee) {
  const [dupe] = await db.select({ id: employees.id }).from(employees).where(eq(employees.email, input.email));
  if (dupe) throw new HttpError(409, "Email đã được sử dụng");

  // Mã NV tự sinh: NV + số lớn nhất hiện có + 1. Hai request cùng lúc có thể sinh trùng mã,
  // ràng buộc UNIQUE sẽ chặn lại và ta thử lại với mã mới.
  for (let attempt = 0; attempt < 3; attempt++) {
    const [{ max }] = await db
      .select({
        max: sql<number>`coalesce(max(cast(substring(${employees.code} from 3) as integer)), 0)`.mapWith(Number),
      })
      .from(employees);
    const code = `NV${String(max + 1).padStart(3, "0")}`;

    try {
      const [row] = await db.insert(employees).values({ ...input, code }).returning();
      return row;
    } catch (err) {
      const constraint = uniqueViolation(err);
      if (!constraint) throw err;
      if (constraint.includes("email")) throw new HttpError(409, "Email đã được sử dụng");
      // trùng mã: vòng lặp thử lại
    }
  }
  throw new HttpError(409, "Không tạo được mã nhân viên, vui lòng thử lại");
}
