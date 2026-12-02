import "dotenv/config";

const isProd = process.env.NODE_ENV === "production";

if (isProd && !process.env.JWT_SECRET) {
  throw new Error("Thiếu JWT_SECRET trong môi trường production");
}

export const config = {
  isProd,
  port: Number(process.env.PORT) || 8000,
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret",
  databaseUrl: process.env.DATABASE_URL ?? "postgres://todo:todo@localhost:5432/todo",
  accessTtl: "15m",
  refreshTtlMs: 7 * 24 * 60 * 60 * 1000,
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20, // số request / 15 phút / IP
  logLevel: process.env.LOG_LEVEL ?? "info",
};
