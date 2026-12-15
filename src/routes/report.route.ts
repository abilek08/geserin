import { Router } from "express";
import {
  getSummaryHandler,
  getDailyHandler,
} from "../controllers/report.controller.ts";
import { requireAuth, requireAdmin } from "../middlewares/authMiddleware.ts";

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

router.get("/summary", getSummaryHandler);
router.get("/daily", getDailyHandler);

export default router;