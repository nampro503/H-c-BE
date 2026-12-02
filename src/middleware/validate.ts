import { Request, Response, NextFunction } from "express";
import { ZodType } from "zod";

// Validate xong thì gán kết quả vào res.locals[key]
// (Express 5 cho req.query là getter chỉ đọc nên không ghi đè được)
export const validate =
  (key: "body" | "query" | "params", schema: ZodType) =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[key]);
    if (!result.success) {
      return res
        .status(400)
        .json({ message: "Dữ liệu không hợp lệ", errors: result.error.issues });
    }
    res.locals[key] = result.data;
    next();
  };
