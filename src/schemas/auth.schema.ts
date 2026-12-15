import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().min(1, "Username tidak boleh kosong"),
  password: z.string().min(1, "Password tidak boleh kosong"),
  shift: z.string().optional().default("Shift 1"),
});

export type LoginInput = z.infer<typeof loginSchema>;