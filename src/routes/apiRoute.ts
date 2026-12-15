import { Router } from "express";
import authRouter from "./auth.route.ts";
import userRouter from "./user.route.ts";
import productRouter from "./product.route.ts";
import voucherRouter from "./voucher.route.ts";
import transactionRouter from "./transaction.route.ts";
import reportRouter from "./report.route.ts";

const router = Router();

router.use("/auth", authRouter);
router.use("/users", userRouter);
router.use("/products", productRouter);
router.use("/vouchers", voucherRouter);
router.use("/transactions", transactionRouter);
router.use("/reports", reportRouter);

export default router;