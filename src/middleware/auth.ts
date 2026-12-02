import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { HttpError } from "../errors";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new HttpError(401, "Thiếu token");

  try {
    const payload = jwt.verify(header.slice(7), config.jwtSecret) as unknown as {
      userId: number;
    };
    res.locals.userId = payload.userId;
    next();
  } catch {
    throw new HttpError(401, "Token không hợp lệ hoặc đã hết hạn");
  }
}
