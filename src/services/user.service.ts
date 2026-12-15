import * as userRepo from "../repositories/user.repository.ts";
import { hashPassword } from "../utils/crypto.ts";
import { AppError } from "../utils/AppError.ts";
import type { CreateUserInput } from "../schemas/user.schema.ts";

export async function getAllUsers(): Promise<userRepo.UserPublic[]> {
  return userRepo.findUsers();
}

export async function createUser(input: CreateUserInput): Promise<userRepo.UserPublic> {
  const existing = userRepo.findUserByUsername(input.username.trim());
  if (existing) {
    throw new AppError(`Username '${input.username}' sudah digunakan`, 409, "USERNAME_ALREADY_EXISTS");
  }

  const passwordHash = hashPassword(input.password);
  return userRepo.createUser({
    fullName: input.fullName.trim(),
    username: input.username.trim(),
    passwordHash,
    role: input.role,
  });
}

export async function deleteUser(id: number, currentUserId?: number): Promise<void> {
  if (currentUserId && id === currentUserId) {
    throw new AppError("Tidak dapat menghapus akun Anda sendiri yang sedang aktif", 400, "CANNOT_DELETE_SELF");
  }

  const existing = userRepo.findUserById(id);
  if (!existing) {
    throw new AppError(`Pengguna dengan ID ${id} tidak ditemukan`, 404, "USER_NOT_FOUND");
  }

  userRepo.deleteUser(id);
}