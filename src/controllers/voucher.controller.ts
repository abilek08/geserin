import type { Request, Response, NextFunction } from "express";
import * as voucherService from "../services/voucher.service.ts";

export async function getVouchersHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const vouchers = await voucherService.getAllVouchers();
    res.status(200).json({
      data: vouchers,
    });
  } catch (error) {
    next(error);
  }
}

export async function createVoucherHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const voucher = await voucherService.createVoucher(req.body);
    res.status(201).json({
      data: voucher,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteVoucherHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    await voucherService.deleteVoucher(id);
    res.status(200).json({
      data: {
        message: "Voucher berhasil dihapus",
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function validateVoucherHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await voucherService.validateVoucher(req.body);
    res.status(200).json({
      data: result,
    });
  } catch (error) {
    next(error);
  }
}