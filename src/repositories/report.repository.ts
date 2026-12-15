import { getDb } from "../database/db.ts";

export interface SummaryReport {
  totalIncome: number;
  totalRevenue: number;
  totalTransactions: number;
  totalCost: number;
  totalProfit: number;
  todayIncome: number;
  todayTransactions: number;
  totalItemsSold: number;
  averageTransaction: number;
}

export interface DailyPoint {
  date: string;
  totalIncome: number;
  revenue: number;
  totalCost: number;
  totalProfit: number;
  transactionCount: number;
  transactions: number;
}

export function getSummaryReport(): SummaryReport {
  const db = getDb();
  
  const totalStmt = db.prepare(`
    SELECT 
      COALESCE(SUM(total), 0) AS total_income,
      COUNT(id) AS total_transactions
    FROM transactions
  `);
  const totalRow = totalStmt.get() as { total_income: number; total_transactions: number };

  const costStmt = db.prepare(`
    SELECT 
      COALESCE(SUM(cost_price * quantity), 0) AS total_cost
    FROM transaction_items
  `);
  const costRow = costStmt.get() as { total_cost: number };

  const todayStmt = db.prepare(`
    SELECT 
      COALESCE(SUM(total), 0) AS today_income,
      COUNT(id) AS today_transactions
    FROM transactions
    WHERE date(created_at) = date('now')
  `);
  const todayRow = todayStmt.get() as { today_income: number; today_transactions: number };

  const itemsStmt = db.prepare(`
    SELECT COALESCE(SUM(quantity), 0) AS total_items
    FROM transaction_items
  `);
  const itemsRow = itemsStmt.get() as { total_items: number };

  const totalIncome = Number(totalRow.total_income);
  const totalCost = Number(costRow.total_cost);
  const totalProfit = totalIncome - totalCost;
  const totalTransactions = Number(totalRow.total_transactions);
  const totalItemsSold = Number(itemsRow.total_items);
  const averageTransaction = totalTransactions > 0 ? Math.round(totalIncome / totalTransactions) : 0;

  return {
    totalIncome,
    totalRevenue: totalIncome,
    totalTransactions,
    totalCost,
    totalProfit,
    todayIncome: Number(todayRow.today_income),
    todayTransactions: Number(todayRow.today_transactions),
    totalItemsSold,
    averageTransaction,
  };
}

export function getDailyRevenueReport(daysCount: number = 7): DailyPoint[] {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT 
      date(t.created_at) AS date_str,
      COALESCE(SUM(t.total), 0) AS daily_income,
      COALESCE(SUM(ti.cost_price * ti.quantity), 0) AS daily_cost,
      COUNT(DISTINCT t.id) AS daily_transactions
    FROM transactions t
    LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
    WHERE date(t.created_at) >= date('now', '-' || ? || ' days')
    GROUP BY date(t.created_at)
    ORDER BY date_str ASC
  `);

  const rows = stmt.all(daysCount) as Array<{
    date_str: string;
    daily_income: number;
    daily_cost: number;
    daily_transactions: number;
  }>;

  // Siapkan map untuk data nyata
  const dataMap = new Map<string, { income: number; cost: number; txCount: number }>();
  for (const r of rows) {
    dataMap.set(r.date_str, {
      income: Number(r.daily_income),
      cost: Number(r.daily_cost),
      txCount: Number(r.daily_transactions),
    });
  }

  // Buat range tanggal N hari ke belakang agar titik grafik kontinu
  const points: DailyPoint[] = [];
  const now = new Date();

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);

    const existing = dataMap.get(dateStr);
    const income = existing ? existing.income : 0;
    const cost = existing ? existing.cost : 0;
    const txCount = existing ? existing.txCount : 0;

    points.push({
      date: dateStr,
      totalIncome: income,
      revenue: income,
      totalCost: cost,
      totalProfit: income - cost,
      transactionCount: txCount,
      transactions: txCount,
    });
  }

  return points;
}