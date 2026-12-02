import pino from "pino";
import { config } from "./config";

export const logger = pino({
  level: process.env.NODE_ENV === "test" ? "silent" : config.logLevel,
  // Dev: in cho dễ đọc. Production: JSON một dòng để công cụ log đọc được
  transport: config.isProd ? undefined : { target: "pino-pretty" },
});
