import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.ts";
import { findSessionByToken, type SessionWithUser } from "../repositories/session.repository.ts";

export interface AuthenticatedRequest extends Request {
  user?: SessionWithUser["user"];
  session?: SessionWithUser;
}

export function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  let token = "";

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  } else if (typeof req.query.token === "string") {
    token = req.query.token.trim();
  }

  if (token) {
    const session = findSessionByToken(token);
    if (session) {
      req.user = session.user;
      req.session = session;
    }
  }

  next();
}

export function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  let token = "";

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  } else if (typeof req.query.token === "string") {
    token = req.query.token.trim();
  }

  if (!token) {
    return next(new AppError("Autentikasi diperlukan. Silakan login terlebih dahulu", 401, "UNAUTHORIZED"));
  }

  const session = findSessionByToken(token);
  if (!session) {
    return next(new AppError("Sesi login tidak valid atau telah berakhir", 401, "SESSION_EXPIRED"));
  }

  req.user = session.user;
  req.session = session;
  next();
}

export function requireAdmin(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    return next(new AppError("Autentikasi diperlukan", 401, "UNAUTHORIZED"));
  }

  if (req.user.role !== "admin") {
    return next(new AppError("Akses ditolak. Fitur ini khusus untuk Administrator", 403, "FORBIDDEN"));
  }

  next();
}