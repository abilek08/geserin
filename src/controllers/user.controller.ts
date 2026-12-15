import type { Response, NextFunction } from "express";
import * as userService from "../services/user.service.ts";
import type { AuthenticatedRequest } from "../middlewares/authMiddleware.ts";

export async function getUsersHandler(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const users = await userService.getAllUsers();
    res.status(200).json({
      data: users,
    });
  } catch (error) {
    next(error);
  }
}

export async function createUserHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await userService.createUser(req.body);
    res.status(201).json({
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteUserHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    await userService.deleteUser(id, req.user?.id);
    res.status(200).json({
      data: {
        message: "Pengguna berhasil dihapus",
      },
    });
  } catch (error) {
    next(error);
  }
}