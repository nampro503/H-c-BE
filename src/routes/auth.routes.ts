import { Router } from "express";
import * as ctrl from "../controllers/auth.controller";
import { validate } from "../middleware/validate";
import { authSchema, refreshSchema } from "../schemas";

const router = Router();
router.post("/register", validate("body", authSchema), ctrl.register);
router.post("/login", validate("body", authSchema), ctrl.login);
router.post("/refresh", validate("body", refreshSchema), ctrl.refresh);
router.post("/logout", validate("body", refreshSchema), ctrl.logout);

export default router;
