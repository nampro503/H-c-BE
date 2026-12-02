import { Request, Response } from "express";
import * as service from "../services/category.service";

export const getAll = async (req: Request, res: Response) => {
  res.json(await service.list(res.locals.userId));
};

export const create = async (req: Request, res: Response) => {
  res.status(201).json(await service.create(res.locals.userId, res.locals.body.name));
};

export const remove = async (req: Request, res: Response) => {
  await service.remove(res.locals.userId, res.locals.params.id);
  res.json({ message: "Đã xóa danh mục" });
};
