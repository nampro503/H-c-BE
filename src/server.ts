import { app } from "./app";
import { config } from "./config";
import { runMigrations } from "./db";
import { logger } from "./logger";

async function main() {
  await runMigrations();

  const server = app.listen(config.port, () => {
    logger.info(`Server đang chạy tại http://localhost:${config.port}`);
  });

  // Tắt êm khi platform gửi SIGTERM (deploy mới, restart)
  process.on("SIGTERM", () => server.close(() => process.exit(0)));
}

main().catch((err) => {
  logger.error({ err }, "Không khởi động được server");
  process.exit(1);
});
