import { z } from "zod";

export const checkoutItemSchema = z.object({
  productId: z
    .number({ error: "productId harus berupa angka" })
    .int("productId harus bilangan bulat")
    .positive("productId harus lebih besar dari 0"),
  quantity: z
    .number({ error: "quantity harus berupa angka" })
    .int("quantity harus bilangan bulat")
    .positive("quantity minimal 1"),
});

export const checkoutSchema = z.object({
  paidAmount: z
    .number({ error: "paidAmount harus berupa angka" })
    .int("paidAmount harus bilangan bulat")
    .nonnegative("paidAmount tidak boleh negatif"),
  paymentMethod: z.enum(["CASH", "QRIS"]).default("CASH"),
  voucherCode: z.string().optional().nullable(),
  customerName: z.string().optional().default("qina (pelanggan)"),
  tableNumber: z.string().optional().default("-"),
  cashierName: z.string().optional(),
  items: z
    .array(checkoutItemSchema)
    .min(1, "Transaksi minimal harus memiliki 1 item"),
});

export const customerOrderSchema = z.object({
  customerName: z.string().min(1, "Nama pemesan tidak boleh kosong").default("qina (pelanggan)"),
  tableNumber: z.string().optional().default("-"),
  voucherCode: z.string().optional().nullable(),
  items: z
    .array(checkoutItemSchema)
    .min(1, "Pesanan minimal harus memiliki 1 item"),
});

export const confirmPaymentSchema = z.object({
  paidAmount: z
    .number({ error: "paidAmount harus berupa angka" })
    .int("paidAmount harus bilangan bulat")
    .nonnegative("paidAmount tidak boleh negatif"),
  cashierName: z.string().optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutItemInput = z.infer<typeof checkoutItemSchema>;
export type CustomerOrderInput = z.infer<typeof customerOrderSchema>;
export type ConfirmPaymentInput = z.infer<typeof confirmPaymentSchema>;