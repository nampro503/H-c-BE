import { Request, Response, NextFunction } from "express";
import { HttpError } from "../errors";

export function notFound(req: Request, res: Response) {
  res.status(404).json({ message: "Không tìm thấy route" });
}

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }
  // JSON body sai cú pháp
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ message: "JSON không hợp lệ" });
  }
  req.log.error({ err }, "Lỗi không mong đợi");
  res.status(500).json({ message: "Lỗi server" });
}
