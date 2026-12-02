import { Router } from "express";
import * as ctrl from "../controllers/category.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { createCategorySchema, idParamSchema } from "../schemas";

const router = Router();
router.use(requireAuth);

router.get("/", ctrl.getAll);
router.post("/", validate("body", createCategorySchema), ctrl.create);
router.delete("/:id", validate("params", idParamSchema), ctrl.remove);

export default router;
