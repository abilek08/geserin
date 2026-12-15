import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError.ts";
import { logger } from "../utils/logger.ts";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    const formattedMessage = err.issues
      .map((issue) => {
        const path = issue.path.join(".");
        return path ? `${path}: ${issue.message}` : issue.message;
      })
      .join("; ");

    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: formattedMessage,
      },
    });
    return;
  }

  const unexpectedError = err instanceof Error ? err : new Error(String(err));
  logger.error(`Unhandled Exception: ${unexpectedError.message}\n${unexpectedError.stack ?? ""}`);

  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Terjadi kesalahan internal pada server",
    },
  });
}
