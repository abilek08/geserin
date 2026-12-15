import { Router } from "express";
import {
  createProduct,
  getProductById,
  getProducts,
  updateProduct,
  adjustStock,
  deleteProduct,
} from "../controllers/product.controller.ts";
import { validateRequest } from "../middlewares/validateRequest.ts";
import { requireAuth, requireAdmin } from "../middlewares/authMiddleware.ts";
import {
  createProductSchema,
  updateProductSchema,
  adjustStockSchema,
} from "../schemas/product.schema.ts";

const router = Router();

router.get("/", getProducts);
router.get("/:id", getProductById);

router.post("/", requireAuth, requireAdmin, validateRequest({ body: createProductSchema }), createProduct);
router.put("/:id", requireAuth, requireAdmin, validateRequest({ body: updateProductSchema }), updateProduct);
router.patch("/:id", requireAuth, requireAdmin, validateRequest({ body: updateProductSchema }), updateProduct);
router.patch("/:id/stock", requireAuth, requireAdmin, validateRequest({ body: adjustStockSchema }), adjustStock);
router.delete("/:id", requireAuth, requireAdmin, deleteProduct);

export default router;