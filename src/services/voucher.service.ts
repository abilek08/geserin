import * as voucherRepo from "../repositories/voucher.repository.ts";
import { AppError } from "../utils/AppError.ts";
import type {
  CreateVoucherInput,
  ValidateVoucherInput,
} from "../schemas/voucher.schema.ts";

export interface VoucherValidationResult {
  valid: boolean;
  code: string;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  discountAmount: number;
  finalTotal: number;
}

export async function getAllVouchers(): Promise<voucherRepo.VoucherRecord[]> {
  return voucherRepo.findVouchers();
}

export async function createVoucher(
  input: CreateVoucherInput
): Promise<voucherRepo.VoucherRecord> {
  const existing = voucherRepo.findVoucherByCode(input.code);
  if (existing) {
    throw new AppError(`Kode voucher '${input.code}' sudah terdaftar`, 409, "VOUCHER_ALREADY_EXISTS");
  }

  return voucherRepo.createVoucher({
    code: input.code,
    discountType: input.discountType,
    discountValue: input.discountValue,
    stock: input.stock,
    minPurchase: input.minPurchase,
  });
}

export async function deleteVoucher(id: number): Promise<void> {
  const existing = voucherRepo.findVoucherById(id);
  if (!existing) {
    throw new AppError(`Voucher dengan ID ${id} tidak ditemukan`, 404, "VOUCHER_NOT_FOUND");
  }
  voucherRepo.deleteVoucher(id);
}

export async function validateVoucher(
  input: ValidateVoucherInput
): Promise<VoucherValidationResult> {
  const voucher = voucherRepo.findVoucherByCode(input.code);
  if (!voucher) {
    throw new AppError(`Kode voucher '${input.code}' tidak valid atau tidak ditemukan`, 404, "VOUCHER_NOT_FOUND");
  }

  if (voucher.stock <= 0) {
    throw new AppError(`Voucher '${input.code}' sudah habis kuotanya`, 400, "VOUCHER_OUT_OF_STOCK");
  }

  if (input.subtotal < voucher.min_purchase) {
    throw new AppError(
      `Minimal belanja untuk menggunakan voucher ini adalah Rp ${voucher.min_purchase.toLocaleString("id-ID")}`,
      400,
      "MIN_PURCHASE_NOT_MET"
    );
  }

  let discountAmount = 0;
  if (voucher.discount_type === "PERCENT") {
    discountAmount = Math.round((input.subtotal * voucher.discount_value) / 100);
  } else {
    discountAmount = voucher.discount_value;
  }

  // Diskon tidak boleh melebihi subtotal
  if (discountAmount > input.subtotal) {
    discountAmount = input.subtotal;
  }

  const finalTotal = Math.max(0, input.subtotal - discountAmount);

  return {
    valid: true,
    code: voucher.code,
    discountType: voucher.discount_type,
    discountValue: voucher.discount_value,
    discountAmount,
    finalTotal,
  };
}