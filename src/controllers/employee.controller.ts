import { Request, Response } from "express";
import * as service from "../services/employee.service";

export const getAll = async (req: Request, res: Response) => {
  res.json(await service.list(res.locals.query));
};

export const getStats = async (req: Request, res: Response) => {
  res.json(await service.stats());
};
