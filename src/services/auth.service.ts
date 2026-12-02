import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { refreshTokens, users } from "../db/schema";
import { config } from "../config";
import { HttpError } from "../errors";

// Refresh token là chuỗi ngẫu nhiên; DB chỉ lưu hash để lộ DB cũng không dùng được token
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

async function issueTokens(userId: number) {
  const accessToken = jwt.sign({ userId }, config.jwtSecret, {
    expiresIn: config.accessTtl as jwt.SignOptions["expiresIn"],
  });
  const refreshToken = randomBytes(48).toString("hex");
  await db.insert(refreshTokens).values({
    userId,
    tokenHash: hashToken(refreshToken),
    expiresAt: Date.now() + config.refreshTtlMs,
  });
  return { accessToken, refreshToken };
}

export async function register(email: string, password: string) {
  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (exists) throw new HttpError(409, "Email đã được đăng ký");

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(users).values({ email, passwordHash }).returning({ id: users.id });
  return issueTokens(user.id);
}

export async function login(email: string, password: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "Sai email hoặc mật khẩu");
  }
  return issueTokens(user.id);
}

// Xoay vòng: mỗi refresh token chỉ dùng được 1 lần, dùng xong sẽ bị xóa và cấp cặp mới
export async function refresh(refreshToken: string) {
  const deleted = await db
    .delete(refreshTokens)
    .where(eq(refreshTokens.tokenHash, hashToken(refreshToken)))
    .returning();
  const row = deleted[0];
  if (!row || row.expiresAt < Date.now()) {
    throw new HttpError(401, "Refresh token không hợp lệ hoặc đã hết hạn");
  }
  return issueTokens(row.userId);
}

export async function logout(refreshToken: string) {
  await db.delete(refreshTokens).where(eq(refreshTokens.tokenHash, hashToken(refreshToken)));
}
