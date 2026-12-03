import { and, count, eq, ilike } from "drizzle-orm";
import { db } from "../db";
import { categories, todos } from "../db/schema";
import { HttpError } from "../errors";
import { assertOwned } from "./category.service";

const columns = {
  id: todos.id,
  title: todos.title,
  completed: todos.completed,
  categoryId: todos.categoryId,
  categoryName: categories.name, // null nếu todo không có danh mục
};

// Người dùng gõ % hoặc _ thì coi là ký tự thường, không phải ký tự đại diện của LIKE
const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");

// LEFT JOIN: todo không có danh mục vẫn xuất hiện
const base = () => db.select(columns).from(todos).leftJoin(categories, eq(todos.categoryId, categories.id));

export async function list(
  userId: number,
  opts: {
    completed?: "true" | "false";
    categoryId?: number;
    search?: string;
    page: number;
    limit: number;
  },
) {
  const where = and(
    eq(todos.userId, userId),
    opts.completed ? eq(todos.completed, opts.completed === "true") : undefined,
    opts.categoryId ? eq(todos.categoryId, opts.categoryId) : undefined,
    opts.search ? ilike(todos.title, `%${escapeLike(opts.search)}%`) : undefined,
  );

  const [{ total }] = await db.select({ total: count() }).from(todos).where(where);
  const data = await base()
    .where(where)
    .orderBy(todos.id)
    .limit(opts.limit)
    .offset((opts.page - 1) * opts.limit);

  return { data, page: opts.page, limit: opts.limit, total };
}

export async function getById(userId: number, id: number) {
  const [todo] = await base().where(and(eq(todos.id, id), eq(todos.userId, userId)));
  if (!todo) throw new HttpError(404, "Không tìm thấy công việc");
  return todo;
}

export async function create(userId: number, data: { title: string; categoryId?: number | null }) {
  if (data.categoryId) await assertOwned(userId, data.categoryId);

  const [row] = await db
    .insert(todos)
    .values({ userId, title: data.title, categoryId: data.categoryId ?? null })
    .returning({ id: todos.id });
  return getById(userId, row.id);
}

export async function update(
  userId: number,
  id: number,
  data: { title?: string; completed?: boolean; categoryId?: number | null },
) {
  const current = await getById(userId, id);
  if (data.categoryId) await assertOwned(userId, data.categoryId);

  // Body rỗng: đảo trạng thái (giữ hành vi cũ của PUT)
  const empty =
    data.title === undefined && data.completed === undefined && data.categoryId === undefined;
  const completed = data.completed ?? (empty ? !current.completed : current.completed);

  await db
    .update(todos)
    .set({
      title: data.title ?? current.title,
      completed,
      // undefined: giữ nguyên, null: bỏ danh mục
      categoryId: data.categoryId === undefined ? current.categoryId : data.categoryId,
    })
    .where(and(eq(todos.id, id), eq(todos.userId, userId)));
  return getById(userId, id);
}

export async function remove(userId: number, id: number) {
  const deleted = await db
    .delete(todos)
    .where(and(eq(todos.id, id), eq(todos.userId, userId)))
    .returning({ id: todos.id });
  if (deleted.length === 0) throw new HttpError(404, "Không tìm thấy công việc để xóa");
}
