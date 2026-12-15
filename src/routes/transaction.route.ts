import { Router } from "express";
import {
  checkout,
  createCustomerOrder,
  confirmCashierPayment,
  getPendingOrders,
  getActiveOrders,
  setOrderReady,
  setOrderCompleted,
  getTransactionById,
  getTransactions,
} from "../controllers/transaction.controller.ts";
import { validateRequest } from "../middlewares/validateRequest.ts";
import {
  checkoutSchema,
  customerOrderSchema,
  confirmPaymentSchema,
} from "../schemas/transaction.schema.ts";
import { optionalAuth, requireAuth } from "../middlewares/authMiddleware.ts";

const router = Router();

// Kasir direct checkout (memerlukan login kasir/admin)
router.post("/", requireAuth, validateRequest({ body: checkoutSchema }), checkout);

// Pelanggan memesan makanan (POV Pembeli - Publik)
router.post(
  "/order",
  validateRequest({ body: customerOrderSchema }),
  createCustomerOrder
);

// Kasir melihat antrean pesanan belum bayar
router.get("/pending", requireAuth, getPendingOrders);

// Kasir melihat seluruh pesanan aktif (pending, processing, ready)
router.get("/active", requireAuth, getActiveOrders);

// Kasir menerima pembayaran tunai & mengonfirmasi lunas
router.post(
  "/:id/pay",
  requireAuth,
  validateRequest({ body: confirmPaymentSchema }),
  confirmCashierPayment
);

// Dapur/Kasir mengubah status menjadi MAKANAN SIAP (Ready)
router.post("/:id/ready", requireAuth, setOrderReady);

// Pesanan selesai diserahkan ke pelanggan (Completed)
router.post("/:id/complete", requireAuth, setOrderCompleted);

// Pengecekan status pesanan spesifik (untuk polling status pembeli - Publik)
router.get("/:id/status", getTransactionById);

// Riwayat transaksi kasir/admin
router.get("/", requireAuth, getTransactions);
router.get("/:id", requireAuth, getTransactionById);

export default router;