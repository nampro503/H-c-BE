import { Request, Response } from "express";
import * as service from "../services/employee.service";

export const getAll = async (req: Request, res: Response) => {
  res.json(await service.list(res.locals.query));
};

export const getStats = async (req: Request, res: Response) => {
  res.json(await service.stats());
};

export const getOne = async (req: Request, res: Response) => {
  res.json(await service.getById(res.locals.params.id));
};

export const create = async (req: Request, res: Response) => {
  res.status(201).json(await service.create(res.locals.body));
};
