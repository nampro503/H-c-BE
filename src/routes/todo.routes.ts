import { Router } from "express";
import * as ctrl from "../controllers/todo.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { createTodoSchema, idParamSchema, listQuerySchema, updateTodoSchema } from "../schemas";

const router = Router();
router.use(requireAuth);

router.get("/", validate("query", listQuerySchema), ctrl.getAll);
router.get("/:id", validate("params", idParamSchema), ctrl.getOne);
router.post("/", validate("body", createTodoSchema), ctrl.create);
router.put(
  "/:id",
  validate("params", idParamSchema),
  validate("body", updateTodoSchema),
  ctrl.update,
);
router.delete("/:id", validate("params", idParamSchema), ctrl.remove);

export default router;
