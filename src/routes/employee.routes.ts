import { Router } from "express";
import * as ctrl from "../controllers/employee.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { createEmployeeSchema, employeeListQuerySchema, idParamSchema } from "../schemas";

const router = Router();
router.use(requireAuth);

router.get("/", validate("query", employeeListQuerySchema), ctrl.getAll);
router.get("/stats", ctrl.getStats); // phải khai báo trước "/:id"
router.get("/:id", validate("params", idParamSchema), ctrl.getOne);
router.post("/", validate("body", createEmployeeSchema), ctrl.create);

export default router;
