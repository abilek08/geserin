import { getDb } from "../database/db.ts";

export interface UserRecord {
  id: number;
  full_name: string;
  username: string;
  password_hash: string;
  role: "admin" | "kasir";
  created_at: string;
}

export interface UserPublic {
  id: number;
  full_name: string;
  username: string;
  role: "admin" | "kasir";
  created_at: string;
}

export interface CreateUserParams {
  fullName: string;
  username: string;
  passwordHash: string;
  role: "admin" | "kasir";
}

export function findUsers(): UserPublic[] {
  const db = getDb();
  const stmt = db.prepare(
    "SELECT id, full_name, username, role, created_at FROM users ORDER BY id ASC"
  );
  return stmt.all() as unknown as UserPublic[];
}

export function findUserById(id: number): UserRecord | null {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM users WHERE id = ?");
  return (stmt.get(id) as unknown as UserRecord | undefined) ?? null;
}

export function findUserByUsername(username: string): UserRecord | null {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM users WHERE username = ?");
  return (stmt.get(username) as unknown as UserRecord | undefined) ?? null;
}

export function createUser(params: CreateUserParams): UserPublic {
  const db = getDb();
  const stmt = db.prepare(
    "INSERT INTO users (full_name, username, password_hash, role) VALUES (?, ?, ?, ?)"
  );
  const result = stmt.run(
    params.fullName,
    params.username,
    params.passwordHash,
    params.role
  );
  const insertedId = Number(result.lastInsertRowid);
  const user = findUserById(insertedId);
  if (!user) {
    throw new Error("Gagal mengambil data user setelah disimpan");
  }
  return {
    id: user.id,
    full_name: user.full_name,
    username: user.username,
    role: user.role,
    created_at: user.created_at,
  };
}

export function deleteUser(id: number): boolean {
  const db = getDb();
  const stmt = db.prepare("DELETE FROM users WHERE id = ?");
  const result = stmt.run(id);
  return Number(result.changes) > 0;
}