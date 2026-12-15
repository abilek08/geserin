import type {
  DailyReportItem,
  LoginResponse,
  Product,
  SummaryReport,
  Transaction,
  TransactionItemInput,
  User,
  Voucher,
  VoucherValidationResult,
} from "./types";

const API_BASE_URL = "/api/v1";

export const TokenStorage = {
  get(): string {
    if (typeof window === "undefined") return "";
    return (
      localStorage.getItem("geserin_token") ||
      localStorage.getItem("cuukimai_token") ||
      ""
    );
  },
  set(token: string) {
    if (typeof window === "undefined") return;
    localStorage.setItem("geserin_token", token);
  },
  remove() {
    if (typeof window === "undefined") return;
    localStorage.removeItem("geserin_token");
    localStorage.removeItem("geserin_user");
    localStorage.removeItem("geserin_shift");
    localStorage.removeItem("cuukimai_token");
    localStorage.removeItem("cuukimai_user");
    localStorage.removeItem("cuukimai_shift");
  },
  getUser(): User | null {
    if (typeof window === "undefined") return null;
    try {
      const data =
        localStorage.getItem("geserin_user") ||
        localStorage.getItem("cuukimai_user");
      return data ? (JSON.parse(data) as User) : null;
    } catch {
      return null;
    }
  },
  setUser(user: User) {
    if (typeof window === "undefined") return;
    localStorage.setItem("geserin_user", JSON.stringify(user));
  },
  getShift(): string {
    if (typeof window === "undefined") return "Shift 1";
    return (
      localStorage.getItem("geserin_shift") ||
      localStorage.getItem("cuukimai_shift") ||
      "Shift 1"
    );
  },
  setShift(shift: string) {
    if (typeof window === "undefined") return;
    localStorage.setItem("geserin_shift", shift);
  },
};

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  const token = TokenStorage.get();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMessage =
      result?.error?.message ||
      `Permintaan gagal dengan status ${response.status}`;
    const errorCode = result?.error?.code || "UNKNOWN_ERROR";
    throw new ApiError(errorMessage, errorCode, response.status);
  }

  return result?.data as T;
}

function normalizeUser(u: any): User {
  if (!u) return u;
  const role = u.role === "cashier" ? "kasir" : u.role;
  return {
    ...u,
    name: u.name || u.full_name || u.fullName || u.username,
    full_name: u.full_name || u.fullName || u.name || u.username,
    role,
  };
}

function normalizeTransaction(tx: any): Transaction {
  if (!tx) return tx;
  return {
    ...tx,
    invoiceNumber: tx.invoiceNumber || tx.code || (tx.id ? `#${tx.id}` : ""),
    code: tx.code || tx.invoiceNumber || "",
    customerName: tx.customerName || tx.customer_name || "Pelanggan",
    customer_name: tx.customer_name || tx.customerName || "Pelanggan",
    tableNumber: tx.tableNumber || tx.table_number || "-",
    table_number: tx.table_number || tx.tableNumber || "-",
    cashierName: tx.cashierName || tx.cashier_name || "Kasir",
    cashier_name: tx.cashier_name || tx.cashierName || "Kasir",
    paymentMethod: tx.paymentMethod || tx.payment_method || "CASH",
    payment_method: tx.payment_method || tx.paymentMethod || "CASH",
    subtotal: tx.subtotal ?? 0,
    totalAmount: tx.totalAmount ?? tx.total ?? 0,
    total: tx.total ?? tx.totalAmount ?? 0,
    paidAmount: tx.paidAmount ?? tx.paid_amount ?? 0,
    paid_amount: tx.paid_amount ?? tx.paidAmount ?? 0,
    changeAmount: tx.changeAmount ?? tx.change ?? 0,
    change: tx.change ?? tx.changeAmount ?? 0,
    discountAmount: tx.discountAmount ?? tx.discount_amount ?? 0,
    discount_amount: tx.discount_amount ?? tx.discountAmount ?? 0,
    voucherCode: tx.voucherCode ?? tx.voucher_code ?? null,
    voucher_code: tx.voucher_code ?? tx.voucherCode ?? null,
    createdAt: tx.createdAt || tx.created_at || new Date().toISOString(),
    created_at: tx.created_at || tx.createdAt || new Date().toISOString(),
  };
}

function normalizeVoucher(v: any): Voucher {
  if (!v) return v;
  const isPercent =
    v.discountType === "PERCENT" ||
    v.discount_type === "PERCENT" ||
    v.discountType === "percentage";
  return {
    ...v,
    discountType: isPercent ? "percentage" : "fixed",
    discount_type: isPercent ? "PERCENT" : "FIXED",
    discountValue: v.discountValue ?? v.discount_value ?? 0,
    discount_value: v.discount_value ?? v.discountValue ?? 0,
    minPurchase: v.minPurchase ?? v.min_purchase ?? 0,
    min_purchase: v.min_purchase ?? v.minPurchase ?? 0,
    stock: v.stock ?? 0,
  };
}

function normalizeSummaryReport(s: any): SummaryReport {
  if (!s) return {
    totalRevenue: 0,
    totalIncome: 0,
    totalTransactions: 0,
    totalItemsSold: 0,
    averageTransaction: 0,
  };
  const totalRev = s.totalRevenue ?? s.totalIncome ?? 0;
  const totalTx = s.totalTransactions ?? 0;
  return {
    ...s,
    totalRevenue: totalRev,
    totalIncome: s.totalIncome ?? totalRev,
    totalTransactions: totalTx,
    totalItemsSold: s.totalItemsSold ?? 0,
    averageTransaction: s.averageTransaction ?? (totalTx > 0 ? Math.round(totalRev / totalTx) : 0),
  };
}

function normalizeDailyReport(items: any[]): DailyReportItem[] {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({
    ...item,
    revenue: item.revenue ?? item.totalIncome ?? 0,
    totalIncome: item.totalIncome ?? item.revenue ?? 0,
    transactions: item.transactions ?? item.transactionCount ?? 0,
    transactionCount: item.transactionCount ?? item.transactions ?? 0,
  }));
}

export const api = {
  // Auth
  login: async (data: { username: string; password: string }) => {
    const res = await apiRequest<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return {
      ...res,
      user: normalizeUser(res.user),
    };
  },
  me: async () => {
    const res = await apiRequest<{ user: User; shift?: string } | User>("/auth/me", { method: "GET" });
    if ("user" in res && res.user) {
      if (res.shift) TokenStorage.setShift(res.shift);
      return normalizeUser(res.user);
    }
    return normalizeUser(res);
  },
  logout: () => apiRequest<void>("/auth/logout", { method: "POST" }),

  // Users
  getUsers: async () => {
    const list = await apiRequest<User[]>("/users", { method: "GET" });
    return (list || []).map(normalizeUser);
  },
  createUser: async (data: {
    username: string;
    password: string;
    name: string;
    role: "admin" | "cashier" | "kasir";
  }) => {
    const userRole = data.role === "cashier" ? "kasir" : data.role;
    const res = await apiRequest<User>("/users", {
      method: "POST",
      body: JSON.stringify({
        username: data.username,
        password: data.password,
        fullName: data.name,
        name: data.name,
        role: userRole,
      }),
    });
    return normalizeUser(res);
  },
  deleteUser: (id: number) =>
    apiRequest<void>(`/users/${id}`, { method: "DELETE" }),

  // Products
  getProducts: (params: { search?: string; categoryId?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.append("search", params.search);
    if (params.categoryId) query.append("categoryId", String(params.categoryId));
    const qs = query.toString();
    return apiRequest<Product[]>(`/products${qs ? `?${qs}` : ""}`, {
      method: "GET",
    });
  },
  getProductById: (id: number) =>
    apiRequest<Product>(`/products/${id}`, { method: "GET" }),
  createProduct: (data: {
    name: string;
    price: number;
    stock: number;
    categoryId?: number;
  }) =>
    apiRequest<Product>("/products", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateProduct: (
    id: number,
    data: Partial<{ name: string; price: number; stock: number; categoryId: number }>
  ) =>
    apiRequest<Product>(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  adjustStock: (id: number, data: { delta?: number; additionalStock?: number }) => {
    const amount = data.additionalStock ?? data.delta ?? 0;
    return apiRequest<Product>(`/products/${id}/stock`, {
      method: "PATCH",
      body: JSON.stringify({ additionalStock: amount, delta: amount }),
    });
  },
  deleteProduct: (id: number) =>
    apiRequest<void>(`/products/${id}`, { method: "DELETE" }),

  // Vouchers
  getVouchers: async () => {
    const list = await apiRequest<Voucher[]>("/vouchers", { method: "GET" });
    return (list || []).map(normalizeVoucher);
  },
  createVoucher: async (data: {
    code: string;
    discountType: "percentage" | "fixed" | "PERCENT" | "FIXED";
    discountValue: number;
    minPurchase?: number;
    stock?: number;
    maxDiscount?: number | null;
  }) => {
    const upperType =
      data.discountType === "percentage" || data.discountType === "PERCENT"
        ? "PERCENT"
        : "FIXED";
    const res = await apiRequest<Voucher>("/vouchers", {
      method: "POST",
      body: JSON.stringify({
        code: data.code,
        discountType: upperType,
        discountValue: data.discountValue,
        minPurchase: data.minPurchase ?? 0,
        stock: data.stock ?? 999,
      }),
    });
    return normalizeVoucher(res);
  },
  deleteVoucher: (id: number) =>
    apiRequest<void>(`/vouchers/${id}`, { method: "DELETE" }),
  validateVoucher: (data: { code: string; subtotal: number }) =>
    apiRequest<VoucherValidationResult>("/vouchers/validate", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Transactions
  checkout: async (data: {
    items: TransactionItemInput[];
    paymentMethod: string;
    paidAmount: number;
    voucherCode?: string;
    customerName?: string;
  }) => {
    const res = await apiRequest<Transaction>("/transactions", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return normalizeTransaction(res);
  },
  createCustomerOrder: async (data: {
    items: TransactionItemInput[];
    customerName: string;
    tableNumber?: string;
    voucherCode?: string;
  }) => {
    const res = await apiRequest<Transaction>("/transactions/order", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return normalizeTransaction(res);
  },
  getPendingOrders: async () => {
    const list = await apiRequest<Transaction[]>("/transactions/pending", { method: "GET" });
    return (list || []).map(normalizeTransaction);
  },
  getActiveOrders: async () => {
    const list = await apiRequest<Transaction[]>("/transactions/active", { method: "GET" });
    return (list || []).map(normalizeTransaction);
  },
  confirmCashierPayment: async (
    id: number,
    data: { paymentMethod: string; paidAmount: number }
  ) => {
    const res = await apiRequest<Transaction>(`/transactions/${id}/pay`, {
      method: "POST",
      body: JSON.stringify(data),
    });
    return normalizeTransaction(res);
  },
  setOrderReady: async (id: number) => {
    const res = await apiRequest<Transaction>(`/transactions/${id}/ready`, { method: "POST" });
    return normalizeTransaction(res);
  },
  setOrderCompleted: async (id: number) => {
    const res = await apiRequest<Transaction>(`/transactions/${id}/complete`, { method: "POST" });
    return normalizeTransaction(res);
  },
  getOrderStatus: async (id: number) => {
    const res = await apiRequest<Transaction>(`/transactions/${id}/status`, { method: "GET" });
    return normalizeTransaction(res);
  },
  getTransactions: async () => {
    const list = await apiRequest<Transaction[]>("/transactions", { method: "GET" });
    return (list || []).map(normalizeTransaction);
  },
  getTransactionById: async (id: number) => {
    const res = await apiRequest<Transaction>(`/transactions/${id}`, { method: "GET" });
    return normalizeTransaction(res);
  },

  // Reports
  getSummaryReport: async () => {
    const res = await apiRequest<SummaryReport>("/reports/summary", { method: "GET" });
    return normalizeSummaryReport(res);
  },
  getDailyReport: async (days = 7) => {
    const res = await apiRequest<DailyReportItem[]>(`/reports/daily?days=${days}`, {
      method: "GET",
    });
    return normalizeDailyReport(res);
  },
};
