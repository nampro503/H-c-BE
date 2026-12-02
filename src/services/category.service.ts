import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { categories } from "../db/schema";
import { HttpError } from "../errors";

const columns = { id: categories.id, name: categories.name };

export function list(userId: number) {
  return db.select(columns).from(categories).where(eq(categories.userId, userId)).orderBy(categories.name);
}

export async function create(userId: number, name: string) {
  const [exists] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.userId, userId), eq(categories.name, name)));
  if (exists) throw new HttpError(409, "Danh mục đã tồn tại");

  const [category] = await db.insert(categories).values({ userId, name }).returning(columns);
  return category;
}

export async function remove(userId: number, id: number) {
  const deleted = await db
    .delete(categories)
    .where(and(eq(categories.id, id), eq(categories.userId, userId)))
    .returning({ id: categories.id });
  if (deleted.length === 0) throw new HttpError(404, "Không tìm thấy danh mục");
}

// Dùng cho todo: đảm bảo category thuộc về user, tránh gắn vào danh mục của người khác
export async function assertOwned(userId: number, id: number) {
  const [row] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.id, id), eq(categories.userId, userId)));
  if (!row) throw new HttpError(400, "Danh mục không hợp lệ");
}
