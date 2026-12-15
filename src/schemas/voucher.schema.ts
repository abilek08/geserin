import { z } from "zod";

export const createVoucherSchema = z.object({
  code: z
    .string()
    .min(1, "Kode voucher tidak boleh kosong")
    .transform((val) => val.trim().toUpperCase()),
  discountType: z
    .string()
    .transform((val) => {
      const upper = val.toUpperCase();
      if (upper === "PERCENTAGE" || upper === "PERCENT") return "PERCENT";
      if (upper === "FIXED") return "FIXED";
      return upper;
    })
    .pipe(
      z.enum(["PERCENT", "FIXED"], {
        error: "Tipe diskon harus 'PERCENT' atau 'FIXED'",
      })
    )
    .default("PERCENT"),
  discountValue: z
    .number({ error: "Nominal diskon harus berupa angka" })
    .int("Nominal diskon harus bilangan bulat")
    .nonnegative("Nominal diskon tidak boleh negatif"),
  stock: z
    .number({ error: "Stok voucher harus berupa angka" })
    .int("Stok voucher harus bilangan bulat")
    .nonnegative("Stok voucher minimal 0")
    .optional()
    .default(999),
  minPurchase: z
    .number({ error: "Minimal pembelian harus berupa angka" })
    .int("Minimal pembelian harus bilangan bulat")
    .nonnegative("Minimal pembelian tidak boleh negatif")
    .optional()
    .default(0),
});

export const validateVoucherSchema = z.object({
  code: z.string().min(1, "Kode voucher tidak boleh kosong"),
  subtotal: z
    .number({ error: "Subtotal harus berupa angka" })
    .int("Subtotal harus bilangan bulat")
    .nonnegative("Subtotal tidak boleh negatif"),
});

export type CreateVoucherInput = z.infer<typeof createVoucherSchema>;
export type ValidateVoucherInput = z.infer<typeof validateVoucherSchema>;