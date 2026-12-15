import { getDb } from "../database/db.ts";
import type { UserPublic } from "./user.repository.ts";

export interface SessionWithUser {
  token: string;
  user_id: number;
  shift: string;
  created_at: string;
  expires_at: string;
  user: UserPublic;
}

export function createSession(
  token: string,
  userId: number,
  shift: string,
  expiresAt: string
): void {
  const db = getDb();
  const stmt = db.prepare(
    "INSERT INTO sessions (token, user_id, shift, expires_at) VALUES (?, ?, ?, ?)"
  );
  stmt.run(token, userId, shift, expiresAt);
}

export function findSessionByToken(token: string): SessionWithUser | null {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT 
      s.token,
      s.user_id,
      s.shift,
      s.created_at,
      s.expires_at,
      u.id AS u_id,
      u.full_name AS u_full_name,
      u.username AS u_username,
      u.role AS u_role,
      u.created_at AS u_created_at
    FROM sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.token = ? AND datetime(s.expires_at) > datetime('now')
  `);
  const row = stmt.get(token) as
    | {
        token: string;
        user_id: number;
        shift: string;
        created_at: string;
        expires_at: string;
        u_id: number;
        u_full_name: string;
        u_username: string;
        u_role: "admin" | "kasir";
        u_created_at: string;
      }
    | undefined;

  if (!row) return null;

  return {
    token: row.token,
    user_id: row.user_id,
    shift: row.shift,
    created_at: row.created_at,
    expires_at: row.expires_at,
    user: {
      id: row.u_id,
      full_name: row.u_full_name,
      username: row.u_username,
      role: row.u_role,
      created_at: row.u_created_at,
    },
  };
}

export function deleteSession(token: string): boolean {
  const db = getDb();
  const stmt = db.prepare("DELETE FROM sessions WHERE token = ?");
  const result = stmt.run(token);
  return Number(result.changes) > 0;
}