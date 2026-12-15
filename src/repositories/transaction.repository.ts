import { getDb } from "../database/db.ts";

export interface TransactionRecord {
  id: number;
  code: string;
  queue_number: string | null;
  customer_name: string | null;
  table_number: string | null;
  cashier_name: string | null;
  payment_method: string;
  status: "PENDING" | "PROCESSING" | "READY" | "PAID" | "CANCELLED";
  subtotal: number;
  voucher_code: string | null;
  discount_amount: number;
  total: number;
  paid_amount: number;
  change: number;
  created_at: string;
}

export interface TransactionItemRecord {
  id: number;
  transaction_id: number;
  product_id: number | null;
  product_name: string | null;
  unit: string | null;
  quantity: number;
  price: number;
  cost_price: number;
  subtotal: number;
  created_at: string;
}

export interface TransactionDetail extends TransactionRecord {
  items: TransactionItemRecord[];
}

export interface InsertTransactionParams {
  code: string;
  queueNumber?: string;
  customerName?: string;
  tableNumber?: string;
  cashierName?: string;
  paymentMethod?: string;
  status?: "PENDING" | "PAID";
  subtotal: number;
  voucherCode?: string | null;
  discountAmount?: number;
  total: number;
  paidAmount: number;
  change: number;
}

export interface InsertTransactionItemParams {
  transactionId: number;
  productId: number;
  quantity: number;
  price: number;
  costPrice?: number;
  subtotal: number;
}

export function insertTransaction(params: InsertTransactionParams): number {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO transactions (
      code, queue_number, customer_name, table_number, cashier_name, payment_method,
      status, subtotal, voucher_code, discount_amount, total, paid_amount, change
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    params.code,
    params.queueNumber ?? "No 0-1",
    params.customerName ?? "Pelanggan",
    params.tableNumber ?? "-",
    params.cashierName ?? "Kasir",
    params.paymentMethod ?? "CASH",
    params.status ?? "PAID",
    params.subtotal,
    params.voucherCode ?? null,
    params.discountAmount ?? 0,
    params.total,
    params.paidAmount,
    params.change
  );
  return Number(result.lastInsertRowid);
}

export function insertTransactionItem(params: InsertTransactionItemParams): number {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO transaction_items (
      transaction_id, product_id, quantity, price, cost_price, subtotal
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    params.transactionId,
    params.productId,
    params.quantity,
    params.price,
    params.costPrice ?? 0,
    params.subtotal
  );
  return Number(result.lastInsertRowid);
}

export function findTransactionById(id: number): TransactionDetail | null {
  const db = getDb();
  const txStmt = db.prepare("SELECT * FROM transactions WHERE id = ?");
  const transaction = txStmt.get(id) as unknown as TransactionRecord | undefined;
  if (!transaction) return null;

  const itemsStmt = db.prepare(`
    SELECT 
      ti.id,
      ti.transaction_id,
      ti.product_id,
      COALESCE(p.name, 'Produk Dihapus') AS product_name,
      p.unit,
      ti.quantity,
      ti.price,
      ti.cost_price,
      ti.subtotal,
      ti.created_at
    FROM transaction_items ti
    LEFT JOIN products p ON ti.product_id = p.id
    WHERE ti.transaction_id = ?
    ORDER BY ti.id ASC
  `);
  const items = itemsStmt.all(id) as unknown as TransactionItemRecord[];

  return {
    ...transaction,
    items,
  };
}

export function findTransactions(): TransactionRecord[] {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM transactions ORDER BY id DESC");
  return stmt.all() as unknown as TransactionRecord[];
}

export function findPendingTransactions(): TransactionRecord[] {
  const db = getDb();
  const stmt = db.prepare("SELECT * FROM transactions WHERE status = 'PENDING' ORDER BY id ASC");
  return stmt.all() as unknown as TransactionRecord[];
}

export function updateTransactionToPaid(
  id: number,
  paidAmount: number,
  change: number,
  cashierName: string,
  newStatus: "PROCESSING" | "PAID" = "PROCESSING"
): boolean {
  const db = getDb();
  const stmt = db.prepare(`
    UPDATE transactions 
    SET status = ?, paid_amount = ?, change = ?, cashier_name = ?
    WHERE id = ?
  `);
  const result = stmt.run(newStatus, paidAmount, change, cashierName, id);
  return Number(result.changes) > 0;
}

export function updateTransactionStatus(
  id: number,
  status: "PENDING" | "PROCESSING" | "READY" | "PAID" | "CANCELLED"
): boolean {
  const db = getDb();
  const stmt = db.prepare("UPDATE transactions SET status = ? WHERE id = ?");
  const result = stmt.run(status, id);
  return Number(result.changes) > 0;
}

export function findActiveOrders(): TransactionRecord[] {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM transactions 
    WHERE status IN ('PENDING', 'PROCESSING', 'READY') 
    ORDER BY id DESC
  `);
  return stmt.all() as unknown as TransactionRecord[];
}

export function countTransactionsToday(): number {
  const db = getDb();
  const stmt = db.prepare(
    "SELECT COUNT(*) as count FROM transactions WHERE date(created_at) = date('now')"
  );
  const row = stmt.get() as { count: number };
  return row ? row.count : 0;
}

export function findRecentPendingOrder(
  customerName: string,
  tableNumber: string
): TransactionDetail | null {
  const db = getDb();
  // Cari pesanan PENDING dari nama & meja yang sama dalam 8 detik terakhir
  const stmt = db.prepare(`
    SELECT * FROM transactions
    WHERE customer_name = ?
      AND table_number = ?
      AND status = 'PENDING'
      AND datetime(created_at) >= datetime('now', '-8 seconds')
    ORDER BY id DESC
    LIMIT 1
  `);
  const row = stmt.get(customerName, tableNumber) as TransactionRecord | undefined;
  if (!row) return null;

  const itemsStmt = db.prepare(`
    SELECT * FROM transaction_items WHERE transaction_id = ?
  `);
  const items = itemsStmt.all(row.id) as unknown as TransactionItemRecord[];
  return { ...row, items };
}