export interface User {
  id: number;
  username: string;
  name?: string;
  full_name?: string;
  role: "admin" | "kasir" | "cashier";
  createdAt?: string;
  created_at?: string;
}

export interface LoginResponse {
  token: string;
  user: User;
  shift?: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  costPrice?: number;
  cost_price?: number;
  stock: number;
  unit?: string;
  categoryId?: number | null;
  category_id?: number | null;
  categoryName?: string | null;
  category_name?: string | null;
  imageUrl?: string | null;
  image_url?: string | null;
  isActive?: number;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

export interface Voucher {
  id: number;
  code: string;
  discountType: "percentage" | "fixed" | "PERCENT" | "FIXED";
  discount_type?: "PERCENT" | "FIXED";
  discountValue: number;
  discount_value?: number;
  minPurchase: number;
  min_purchase?: number;
  stock?: number;
  maxDiscount?: number | null;
  isActive?: number;
  expiresAt?: string | null;
  createdAt?: string;
  created_at?: string;
}

export interface VoucherValidationResult {
  valid: boolean;
  voucher?: Voucher;
  discountAmount: number;
}

export interface TransactionItemInput {
  productId: number;
  quantity: number;
}

export interface TransactionItem {
  id?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Transaction {
  id: number;
  invoiceNumber?: string;
  code?: string;
  cashierId?: number | null;
  cashierName?: string | null;
  cashier_name?: string | null;
  customerName?: string | null;
  customer_name?: string | null;
  tableNumber?: string | null;
  table_number?: string | null;
  orderType?: string;
  status: string;
  paymentMethod?: string;
  payment_method?: string;
  subtotal: number;
  discountAmount: number;
  discount_amount?: number;
  totalAmount: number;
  total?: number;
  paidAmount: number;
  paid_amount?: number;
  changeAmount: number;
  change?: number;
  voucherCode?: string | null;
  voucher_code?: string | null;
  items?: TransactionItem[];
  createdAt: string;
  created_at?: string;
}

export interface SummaryReport {
  totalRevenue: number;
  totalIncome?: number;
  totalTransactions: number;
  totalItemsSold: number;
  averageTransaction: number;
  totalCost?: number;
  totalProfit?: number;
  todayIncome?: number;
  todayTransactions?: number;
  topProducts?: Array<{
    productId: number;
    productName: string;
    totalQuantity: number;
    totalRevenue: number;
  }>;
}

export interface DailyReportItem {
  date: string;
  revenue: number;
  totalIncome?: number;
  transactions: number;
  transactionCount?: number;
  totalCost?: number;
  totalProfit?: number;
}
