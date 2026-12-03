import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { pinoHttp } from "pino-http";
import { config } from "./config";
import { logger } from "./logger";
import authRoutes from "./routes/auth.routes";
import todoRoutes from "./routes/todo.routes";
import categoryRoutes from "./routes/category.routes";
import employeeRoutes from "./routes/employee.routes";
import { errorHandler, notFound } from "./middleware/error";

export const app = express();

// Sau reverse proxy (Render, Railway...) cần tin header X-Forwarded-For
// để rate limit và log lấy đúng IP của khách thay vì IP của proxy
if (config.isProd) app.set("trust proxy", 1);

app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === "/health" } }));
app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: "10kb" }));

// Health check cho Docker / Render / Railway
app.get("/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// Giới hạn số lần gọi auth để chống dò mật khẩu
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.authRateLimitMax,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Quá nhiều yêu cầu, thử lại sau" },
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/todos", todoRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/employees", employeeRoutes);

app.use(notFound);
app.use(errorHandler);
