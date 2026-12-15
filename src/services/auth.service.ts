import * as userRepo from "../repositories/user.repository.ts";
import * as sessionRepo from "../repositories/session.repository.ts";
import { verifyPassword, generateToken } from "../utils/crypto.ts";
import { AppError } from "../utils/AppError.ts";
import type { LoginInput } from "../schemas/auth.schema.ts";

export interface LoginResponse {
  token: string;
  user: userRepo.UserPublic;
  shift: string;
}

export async function login(input: LoginInput): Promise<LoginResponse> {
  const user = userRepo.findUserByUsername(input.username.trim());
  if (!user) {
    throw new AppError("Username atau password salah", 401, "INVALID_CREDENTIALS");
  }

  const isPasswordValid = verifyPassword(input.password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError("Username atau password salah", 401, "INVALID_CREDENTIALS");
  }

  const token = generateToken();
  const expiresDate = new Date();
  expiresDate.setDate(expiresDate.getDate() + 7); // 7 hari
  const expiresAt = expiresDate.toISOString();

  const shift = input.shift?.trim() || "Shift 1";

  sessionRepo.createSession(token, user.id, shift, expiresAt);

  return {
    token,
    user: {
      id: user.id,
      full_name: user.full_name,
      username: user.username,
      role: user.role,
      created_at: user.created_at,
    },
    shift,
  };
}

export async function logout(token: string): Promise<void> {
  sessionRepo.deleteSession(token);
}