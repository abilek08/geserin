import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().min(1, "Nama produk tidak boleh kosong"),
  price: z.number().int().nonnegative("Harga harus berupa bilangan bulat >= 0"),
  costPrice: z.number().int().nonnegative("Harga modal harus >= 0").optional().default(0),
  stock: z.number().int().nonnegative("Stok harus >= 0").optional().default(0),
  categoryId: z.number().int().positive().nullable().optional(),
  unit: z.string().optional().default("pcs"),
  imageUrl: z.string().nullable().optional(),
});

export const updateProductSchema = z.object({
  name: z.string().min(1, "Nama produk tidak boleh kosong").optional(),
  price: z.number().int().nonnegative("Harga harus berupa bilangan bulat >= 0").optional(),
  costPrice: z.number().int().nonnegative("Harga modal harus >= 0").optional(),
  stock: z.number().int().nonnegative("Stok harus >= 0").optional(),
  categoryId: z.number().int().positive().nullable().optional(),
  unit: z.string().optional(),
  imageUrl: z.string().nullable().optional(),
});

export const adjustStockSchema = z
  .object({
    additionalStock: z
      .number({ error: "Penambahan stok harus berupa angka" })
      .int("Penambahan stok harus berupa bilangan bulat")
      .optional(),
    delta: z
      .number({ error: "Penambahan stok harus berupa angka" })
      .int("Penambahan stok harus berupa bilangan bulat")
      .optional(),
  })
  .refine(
    (data) => data.additionalStock !== undefined || data.delta !== undefined,
    {
      message: "additionalStock atau delta harus diisi",
    }
  )
  .transform((data) => ({
    additionalStock: (data.additionalStock ?? data.delta) as number,
  }));

export const adjustPriceSchema = z.object({
  costPrice: z.number().int().nonnegative("Harga modal harus >= 0").optional(),
  price: z.number().int().nonnegative("Harga jual harus >= 0"),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
export type AdjustPriceInput = z.infer<typeof adjustPriceSchema>;