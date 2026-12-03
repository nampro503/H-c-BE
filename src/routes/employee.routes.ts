import { Router } from "express";
import * as ctrl from "../controllers/employee.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { employeeListQuerySchema } from "../schemas";

const router = Router();
router.use(requireAuth);

router.get("/", validate("query", employeeListQuerySchema), ctrl.getAll);
router.get("/stats", ctrl.getStats);

export default router;
