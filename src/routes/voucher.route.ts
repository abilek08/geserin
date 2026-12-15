import { Router } from "express";
import {
  getVouchersHandler,
  createVoucherHandler,
  deleteVoucherHandler,
  validateVoucherHandler,
} from "../controllers/voucher.controller.ts";
import { validateRequest } from "../middlewares/validateRequest.ts";
import {
  createVoucherSchema,
  validateVoucherSchema,
} from "../schemas/voucher.schema.ts";
import { requireAuth, requireAdmin } from "../middlewares/authMiddleware.ts";

const router = Router();

router.get("/", getVouchersHandler);
router.post(
  "/",
  requireAuth,
  requireAdmin,
  validateRequest({ body: createVoucherSchema }),
  createVoucherHandler
);
router.delete("/:id", requireAuth, requireAdmin, deleteVoucherHandler);
router.post(
  "/validate",
  validateRequest({ body: validateVoucherSchema }),
  validateVoucherHandler
);

export default router;