import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzleLite } from "drizzle-orm/pglite";
import { migrate as migrateLite } from "drizzle-orm/pglite/migrator";
import { PGlite } from "@electric-sql/pglite";
import { config } from "../config";
import { logger } from "../logger";
import * as schema from "./schema";

// DATABASE_URL=memory:// -> PGlite (Postgres chạy trong tiến trình Node, dùng cho test)
// Còn lại -> PostgreSQL thật qua node-postgres
const inMemory = config.databaseUrl.startsWith("memory://");

const pgDb = inMemory
  ? undefined
  : drizzlePg({
      connection: {
        connectionString: config.databaseUrl,
        // Không chờ vô hạn khi đường mạng tới database bị treo: sau 15 giây báo lỗi để còn thử lại
        connectionTimeoutMillis: 15_000,
        // Database cloud (Neon...) hay cắt kết nối rảnh, TCP keepalive giúp phát hiện sớm
        keepAlive: true,
        max: 5,
      },
      schema,
    });
const liteDb = inMemory ? drizzleLite(new PGlite(), { schema }) : undefined;

// Hai driver có cùng API truy vấn nên ép kiểu về một loại để service dùng chung
export const db = (pgDb ?? liteDb) as NonNullable<typeof pgDb>;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Chạy migration lúc khởi động. Với database trên cloud, lần kết nối đầu có thể thất bại vì
// compute đang khởi động lại hoặc mạng chập chờn, nên thử lại vài lần trước khi bỏ cuộc.
export async function runMigrations(attempts = 4) {
  if (!pgDb) {
    await migrateLite(liteDb!, { migrationsFolder: "drizzle" });
    return;
  }

  for (let attempt = 1; ; attempt++) {
    try {
      await migratePg(pgDb, { migrationsFolder: "drizzle" });
      return;
    } catch (err) {
      if (attempt >= attempts) throw err;
      const wait = attempt * 3000;
      logger.warn(
        { err: (err as Error).cause ?? err },
        `Kết nối database lỗi (lần ${attempt}/${attempts}), thử lại sau ${wait / 1000}s`,
      );
      await sleep(wait);
    }
  }
}
