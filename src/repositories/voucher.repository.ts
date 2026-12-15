import { getDb } from "../database/db.ts";

export interface VoucherRecord {
  id: number;
  code: string;
  discount_type: "PERCENT" | "FIXED";
  discount_value: number;
  stock: number;
  min_purchase: number;
  created_at: string;
  updated_at: string;
}

export interface CreateVoucherParams {
  code: string;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  stock: number;
  minPurchase: number;
}

export function findVouchers(): VoucherRecord[] {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM vouchers ORDER BY id DESC");
  return stmt.all() as unknown as VoucherRecord[];
}

export function findVoucherById(id: number): VoucherRecord | null {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM vouchers WHERE id = ?");
  return (stmt.get(id) as unknown as VoucherRecord | undefined) ?? null;
}

export function findVoucherByCode(code: string): VoucherRecord | null {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM vouchers WHERE UPPER(code) = UPPER(?)");
  return (stmt.get(code) as unknown as VoucherRecord | undefined) ?? null;
}

export function createVoucher(params: CreateVoucherParams): VoucherRecord {
  const db = getDb();
  const stmt = db.prepare(
    "INSERT INTO vouchers (code, discount_type, discount_value, stock, min_purchase) VALUES (?, ?, ?, ?, ?)"
  );
  const result = stmt.run(
    params.code,
    params.discountType,
    params.discountValue,
    params.stock,
    params.minPurchase
  );
  const insertedId = Number(result.lastInsertRowid);
  const voucher = findVoucherById(insertedId);
  if (!voucher) {
    throw new Error("Gagal mengambil data voucher setelah disimpan");
  }
  return voucher;
}

export function decreaseVoucherStock(id: number): boolean {
  const db = getDb();
  const stmt = db.prepare(
    "UPDATE vouchers SET stock = stock - 1, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND stock > 0"
  );
  const result = stmt.run(id);
  return Number(result.changes) > 0;
}

export function deleteVoucher(id: number): boolean {
  const db = getDb();
  const stmt = db.prepare("DELETE FROM vouchers WHERE id = ?");
  const result = stmt.run(id);
  return Number(result.changes) > 0;
}