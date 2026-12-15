import type { Request, Response, NextFunction } from "express";
import * as reportService from "../services/report.service.ts";

export async function getSummaryHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const summary = await reportService.getSummary();
    res.status(200).json({
      data: summary,
    });
  } catch (error) {
    next(error);
  }
}

export async function getDailyHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const days = req.query.days ? Number(req.query.days) : 7;
    const daily = await reportService.getDailyRevenue(days);
    res.status(200).json({
      data: daily,
    });
  } catch (error) {
    next(error);
  }
}