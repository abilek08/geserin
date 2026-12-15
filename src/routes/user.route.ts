import { Router } from "express";
import {
  getUsersHandler,
  createUserHandler,
  deleteUserHandler,
} from "../controllers/user.controller.ts";
import { validateRequest } from "../middlewares/validateRequest.ts";
import { createUserSchema } from "../schemas/user.schema.ts";
import { requireAuth, requireAdmin } from "../middlewares/authMiddleware.ts";

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

router.get("/", getUsersHandler);
router.post("/", validateRequest({ body: createUserSchema }), createUserHandler);
router.delete("/:id", deleteUserHandler);

export default router;