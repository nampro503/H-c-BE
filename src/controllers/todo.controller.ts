import { Request, Response } from "express";
import * as service from "../services/todo.service";

// Express 5 tự chuyển lỗi của handler async sang errorHandler
export const getAll = async (req: Request, res: Response) => {
  res.json(await service.list(res.locals.userId, res.locals.query));
};

export const getOne = async (req: Request, res: Response) => {
  res.json(await service.getById(res.locals.userId, res.locals.params.id));
};

export const create = async (req: Request, res: Response) => {
  res.status(201).json(await service.create(res.locals.userId, res.locals.body));
};

export const update = async (req: Request, res: Response) => {
  res.json(await service.update(res.locals.userId, res.locals.params.id, res.locals.body));
};

export const remove = async (req: Request, res: Response) => {
  await service.remove(res.locals.userId, res.locals.params.id);
  res.json({ message: "Đã xóa thành công" });
};
