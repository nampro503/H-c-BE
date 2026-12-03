import { count } from "drizzle-orm";
import { db, runMigrations } from "./index";
import { employeeSeeds } from "./seed-data";
import { employees } from "./schema";

// Chạy: npm run db:seed
// Chỉ thêm dữ liệu khi bảng employees đang trống, chạy nhiều lần không bị trùng.
async function main() {
  await runMigrations();

  const [{ n }] = await db.select({ n: count() }).from(employees);
  if (n > 0) {
    console.log(`Bảng employees đã có ${n} dòng, bỏ qua.`);
    return;
  }

  await db.insert(employees).values(employeeSeeds);
  console.log(`Đã thêm ${employeeSeeds.length} nhân viên.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
