import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzleLite } from "drizzle-orm/pglite";
import { migrate as migrateLite } from "drizzle-orm/pglite/migrator";
import { PGlite } from "@electric-sql/pglite";
import { config } from "../config";
import * as schema from "./schema";

// DATABASE_URL=memory:// -> PGlite (Postgres chạy trong tiến trình Node, dùng cho test)
// Còn lại -> PostgreSQL thật qua node-postgres
const inMemory = config.databaseUrl.startsWith("memory://");

const pgDb = inMemory
  ? undefined
  : drizzlePg(config.databaseUrl, { schema });
const liteDb = inMemory ? drizzleLite(new PGlite(), { schema }) : undefined;

// Hai driver có cùng API truy vấn nên ép kiểu về một loại để service dùng chung
export const db = (pgDb ?? liteDb) as NonNullable<typeof pgDb>;

export async function runMigrations() {
  if (pgDb) await migratePg(pgDb, { migrationsFolder: "drizzle" });
  else await migrateLite(liteDb!, { migrationsFolder: "drizzle" });
}
