import { Request, Response } from "express";
import * as service from "../services/auth.service";

export const register = async (req: Request, res: Response) => {
  const { email, password } = res.locals.body;
  res.status(201).json(await service.register(email, password));
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = res.locals.body;
  res.json(await service.login(email, password));
};

export const refresh = async (req: Request, res: Response) => {
  res.json(await service.refresh(res.locals.body.refreshToken));
};

export const logout = async (req: Request, res: Response) => {
  await service.logout(res.locals.body.refreshToken);
  res.json({ message: "Đã đăng xuất" });
};
