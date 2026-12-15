import { z } from "zod";

export const createUserSchema = z
  .object({
    fullName: z.string().min(1, "Nama lengkap tidak boleh kosong").optional(),
    name: z.string().min(1, "Nama lengkap tidak boleh kosong").optional(),
    username: z
      .string()
      .min(3, "Username minimal 3 karakter")
      .regex(/^[a-zA-Z0-9_]+$/, "Username hanya boleh huruf, angka, dan underscore"),
    password: z.string().min(4, "Password minimal 4 karakter"),
    role: z
      .string()
      .transform((val) => (val === "cashier" ? "kasir" : val))
      .pipe(
        z.enum(["admin", "kasir"], {
          error: "Role harus berupa 'admin' atau 'kasir'",
        })
      ),
  })
  .refine((data) => data.fullName !== undefined || data.name !== undefined, {
    message: "Nama lengkap tidak boleh kosong",
  })
  .transform((data) => ({
    fullName: (data.fullName || data.name) as string,
    username: data.username,
    password: data.password,
    role: data.role as "admin" | "kasir",
  }));

export type CreateUserInput = z.infer<typeof createUserSchema>;