import type { Response, NextFunction } from "express";
import * as authService from "../services/auth.service.ts";
import type { AuthenticatedRequest } from "../middlewares/authMiddleware.ts";

export async function loginHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await authService.login(req.body);
    res.status(200).json({
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function meHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    res.status(200).json({
      data: {
        user: req.user,
        shift: req.session?.shift ?? "Shift 1",
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function logoutHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.session?.token;
    if (token) {
      await authService.logout(token);
    }
    res.status(200).json({
      data: {
        message: "Logout berhasil",
      },
    });
  } catch (error) {
    next(error);
  }
}