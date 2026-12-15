import { Router } from "express";
import {
  loginHandler,
  meHandler,
  logoutHandler,
} from "../controllers/auth.controller.ts";
import { validateRequest } from "../middlewares/validateRequest.ts";
import { loginSchema } from "../schemas/auth.schema.ts";
import { requireAuth } from "../middlewares/authMiddleware.ts";

const router = Router();

router.post("/login", validateRequest({ body: loginSchema }), loginHandler);
router.get("/me", requireAuth, meHandler);
router.post("/logout", requireAuth, logoutHandler);

export default router;