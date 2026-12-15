// API Client untuk GESERIN POS

const API_BASE_URL = "/api/v1";

const TokenStorage = {
  get() {
    return (
      localStorage.getItem("geserin_token") ||
      localStorage.getItem("cuukimai_token") ||
      ""
    );
  },
  set(token) {
    localStorage.setItem("geserin_token", token);
  },
  remove() {
    localStorage.removeItem("geserin_token");
    localStorage.removeItem("geserin_user");
    localStorage.removeItem("geserin_shift");
    localStorage.removeItem("cuukimai_token");
    localStorage.removeItem("cuukimai_user");
    localStorage.removeItem("cuukimai_shift");
  },
  getUser() {
    try {
      const data =
        localStorage.getItem("geserin_user") ||
        localStorage.getItem("cuukimai_user");
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },
  setUser(user) {
    localStorage.setItem("geserin_user", JSON.stringify(user));
  },
  getShift() {
    return (
      localStorage.getItem("geserin_shift") ||
      localStorage.getItem("cuukimai_shift") ||
      "Shift 1"
    );
  },
  setShift(shift) {
    localStorage.setItem("geserin_shift", shift);
  },
};

async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const token = TokenStorage.get();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);
    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMessage =
        result?.error?.message ||
        `Permintaan gagal dengan status ${response.status}`;
      const errorCode = result?.error?.code || "UNKNOWN_ERROR";
      const error = new Error(errorMessage);
      error.code = errorCode;
      error.status = response.status;
      throw error;
    }

    return result?.data;
  } catch (error) {
    console.error(`[API Error] ${endpoint}:`, error);
    throw error;
  }
}

const api = {
  // Auth
  login: (data) => apiRequest("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  me: () => apiRequest("/auth/me", { method: "GET" }),
  logout: () => apiRequest("/auth/logout", { method: "POST" }),

  // Users
  getUsers: () => apiRequest("/users", { method: "GET" }),
  createUser: (data) => apiRequest("/users", { method: "POST", body: JSON.stringify(data) }),
  deleteUser: (id) => apiRequest(`/users/${id}`, { method: "DELETE" }),

  // Products
  getProducts: (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.append("search", params.search);
    if (params.categoryId) query.append("categoryId", params.categoryId);
    const qs = query.toString();
    return apiRequest(`/products${qs ? `?${qs}` : ""}`, { method: "GET" });
  },
  getProductById: (id) => apiRequest(`/products/${id}`, { method: "GET" }),
  createProduct: (data) => apiRequest("/products", { method: "POST", body: JSON.stringify(data) }),
  updateProduct: (id, data) => apiRequest(`/products/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  adjustStock: (id, data) => apiRequest(`/products/${id}/stock`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteProduct: (id) => apiRequest(`/products/${id}`, { method: "DELETE" }),

  // Vouchers
  getVouchers: () => apiRequest("/vouchers", { method: "GET" }),
  createVoucher: (data) => apiRequest("/vouchers", { method: "POST", body: JSON.stringify(data) }),
  deleteVoucher: (id) => apiRequest(`/vouchers/${id}`, { method: "DELETE" }),
  validateVoucher: (data) => apiRequest("/vouchers/validate", { method: "POST", body: JSON.stringify(data) }),

  // Transactions
  checkout: (data) => apiRequest("/transactions", { method: "POST", body: JSON.stringify(data) }),
  createCustomerOrder: (data) => apiRequest("/transactions/order", { method: "POST", body: JSON.stringify(data) }),
  getPendingOrders: () => apiRequest("/transactions/pending", { method: "GET" }),
  getActiveOrders: () => apiRequest("/transactions/active", { method: "GET" }),
  confirmCashierPayment: (id, data) => apiRequest(`/transactions/${id}/pay`, { method: "POST", body: JSON.stringify(data) }),
  setOrderReady: (id) => apiRequest(`/transactions/${id}/ready`, { method: "POST" }),
  setOrderCompleted: (id) => apiRequest(`/transactions/${id}/complete`, { method: "POST" }),
  getOrderStatus: (id) => apiRequest(`/transactions/${id}/status`, { method: "GET" }),
  getTransactions: () => apiRequest("/transactions", { method: "GET" }),
  getTransactionById: (id) => apiRequest(`/transactions/${id}`, { method: "GET" }),

  // Reports
  getSummaryReport: () => apiRequest("/reports/summary", { method: "GET" }),
  getDailyReport: (days = 7) => apiRequest(`/reports/daily?days=${days}`, { method: "GET" }),
};

window.TokenStorage = TokenStorage;
window.api = api;