import { runTransaction } from "../database/db.ts";
import { AppError } from "../utils/AppError.ts";
import type {
  CheckoutInput,
  CustomerOrderInput,
  ConfirmPaymentInput,
} from "../schemas/transaction.schema.ts";
import * as productRepo from "../repositories/product.repository.ts";
import * as transactionRepo from "../repositories/transaction.repository.ts";
import * as voucherRepo from "../repositories/voucher.repository.ts";

export interface ReceiptItem {
  id: number;
  productId: number;
  name: string;
  unit: string;
  price: number;
  costPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Receipt {
  id: number;
  code: string;
  queueNumber: string;
  storeName: string;
  storeAddress: string;
  storePhone: string;
  customerName: string;
  tableNumber: string;
  cashierName: string;
  paymentMethod: string;
  status: "PENDING" | "PROCESSING" | "READY" | "PAID" | "CANCELLED";
  subtotal: number;
  voucherCode: string | null;
  discountPercent: number;
  discountAmount: number;
  total: number;
  paidAmount: number;
  change: number;
  totalQty: number;
  createdAt: string;
  formattedDate: string;
  formattedTime: string;
  items: ReceiptItem[];
}

function generateTransactionCode(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `TRX-${dateStr}-${randomPart}`;
}

export async function checkout(
  input: CheckoutInput,
  authenticatedCashierName?: string
): Promise<Receipt> {
  // 1. Konsolidasi item jika terdapat productId yang sama di request
  const consolidatedItems = new Map<number, number>();
  for (const item of input.items) {
    const currentQty = consolidatedItems.get(item.productId) ?? 0;
    consolidatedItems.set(item.productId, currentQty + item.quantity);
  }

  // 2. Validasi ketersediaan produk dan hitung subtotal kotor
  interface PreparedItem {
    productId: number;
    name: string;
    unit: string;
    price: number;
    costPrice: number;
    quantity: number;
    subtotal: number;
  }

  const preparedItems: PreparedItem[] = [];
  let calculatedSubtotal = 0;
  let totalQty = 0;

  for (const [productId, quantity] of consolidatedItems.entries()) {
    const product = productRepo.findProductById(productId);
    if (!product) {
      throw new AppError(
        `Produk dengan ID ${productId} tidak ditemukan`,
        404,
        "PRODUCT_NOT_FOUND"
      );
    }

    if (product.stock < quantity) {
      throw new AppError(
        `Stok produk '${product.name}' tidak mencukupi (sisa: ${product.stock}, diminta: ${quantity})`,
        409,
        "INSUFFICIENT_STOCK"
      );
    }

    const subtotal = product.price * quantity;
    calculatedSubtotal += subtotal;
    totalQty += quantity;

    preparedItems.push({
      productId,
      name: product.name,
      unit: product.unit || "pcs",
      price: product.price,
      costPrice: product.cost_price || 0,
      quantity,
      subtotal,
    });
  }

  // 3. Validasi & Hitung Diskon Voucher jika ada
  let discountAmount = 0;
  let discountPercent = 0;
  let validatedVoucher: voucherRepo.VoucherRecord | null = null;

  if (input.voucherCode && input.voucherCode.trim() !== "") {
    const vCode = input.voucherCode.trim();
    validatedVoucher = voucherRepo.findVoucherByCode(vCode);

    if (!validatedVoucher) {
      throw new AppError(`Voucher '${vCode}' tidak ditemukan`, 404, "VOUCHER_NOT_FOUND");
    }

    if (validatedVoucher.stock <= 0) {
      throw new AppError(`Voucher '${vCode}' sudah habis kuotanya`, 400, "VOUCHER_OUT_OF_STOCK");
    }

    if (calculatedSubtotal < validatedVoucher.min_purchase) {
      throw new AppError(
        `Minimal transaksi untuk voucher ini adalah Rp ${validatedVoucher.min_purchase.toLocaleString("id-ID")}`,
        400,
        "MIN_PURCHASE_NOT_MET"
      );
    }

    if (validatedVoucher.discount_type === "PERCENT") {
      discountPercent = validatedVoucher.discount_value;
      discountAmount = Math.round((calculatedSubtotal * discountPercent) / 100);
    } else {
      discountAmount = validatedVoucher.discount_value;
      discountPercent = calculatedSubtotal > 0 ? Math.round((discountAmount / calculatedSubtotal) * 100) : 0;
    }

    if (discountAmount > calculatedSubtotal) {
      discountAmount = calculatedSubtotal;
    }
  }

  const finalTotal = Math.max(0, calculatedSubtotal - discountAmount);
  const paymentMethod = input.paymentMethod || "CASH";

  // 4. Validasi pembayaran
  let paidAmount = input.paidAmount;
  let change = 0;

  if (paymentMethod === "QRIS") {
    // Pada metode QRIS, nominal yang dibayar pas sesuai finalTotal
    paidAmount = finalTotal;
    change = 0;
  } else {
    // CASH
    if (paidAmount < finalTotal) {
      throw new AppError(
        `Nominal pembayaran kurang. Total: Rp ${finalTotal.toLocaleString("id-ID")}, Dibayar: Rp ${paidAmount.toLocaleString("id-ID")}`,
        400,
        "INSUFFICIENT_PAYMENT"
      );
    }
    change = paidAmount - finalTotal;
  }

  const code = generateTransactionCode();
  const todayTxCount = transactionRepo.countTransactionsToday();
  const queueNumber = `No 0-${todayTxCount + 1} (antrean/urutan)`;

  const cashierName = authenticatedCashierName || input.cashierName || "caitly(kasir)";
  const customerName = input.customerName || "qina (pelanggan)";

  // 5. Eksekusi database transaction secara atomic
  const createdReceipt = runTransaction<Receipt>(() => {
    // Kurangi stok setiap produk secara aman
    for (const item of preparedItems) {
      const stockUpdated = productRepo.decreaseProductStock(item.productId, item.quantity);
      if (!stockUpdated) {
        throw new AppError(
          `Gagal memotong stok produk '${item.name}' karena stok telah berubah`,
          409,
          "INSUFFICIENT_STOCK"
        );
      }
    }

    // Kurangi kuota voucher jika dipakai
    if (validatedVoucher) {
      const voucherUpdated = voucherRepo.decreaseVoucherStock(validatedVoucher.id);
      if (!voucherUpdated) {
        throw new AppError(
          `Gagal menggunakan voucher '${validatedVoucher.code}', kuota telah habis`,
          409,
          "VOUCHER_OUT_OF_STOCK"
        );
      }
    }

    // Catat transaksi utama
    const transactionId = transactionRepo.insertTransaction({
      code,
      queueNumber,
      customerName,
      tableNumber: input.tableNumber || "-",
      cashierName,
      paymentMethod,
      status: "PAID",
      subtotal: calculatedSubtotal,
      voucherCode: validatedVoucher ? validatedVoucher.code : null,
      discountAmount,
      total: finalTotal,
      paidAmount,
      change,
    });

    // Catat rincian item transaksi
    const receiptItems: ReceiptItem[] = [];
    for (const item of preparedItems) {
      const itemId = transactionRepo.insertTransactionItem({
        transactionId,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
        costPrice: item.costPrice,
        subtotal: item.subtotal,
      });

      receiptItems.push({
        id: itemId,
        productId: item.productId,
        name: item.name,
        unit: item.unit,
        price: item.price,
        costPrice: item.costPrice,
        quantity: item.quantity,
        subtotal: item.subtotal,
      });
    }

    const txRecord = transactionRepo.findTransactionById(transactionId);
    const createdAt = txRecord?.created_at ?? new Date().toISOString();
    const dateObj = new Date(createdAt);

    return {
      id: transactionId,
      code,
      queueNumber,
      storeName: "nama toko",
      storeAddress: "alamat toko",
      storePhone: "no telp +62012345678910",
      customerName,
      tableNumber: input.tableNumber || "-",
      cashierName,
      paymentMethod,
      status: "PAID",
      subtotal: calculatedSubtotal,
      voucherCode: validatedVoucher ? validatedVoucher.code : null,
      discountPercent,
      discountAmount,
      total: finalTotal,
      paidAmount,
      change,
      totalQty,
      createdAt,
      formattedDate: dateObj.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
      }),
      formattedTime: dateObj.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }),
      items: receiptItems,
    };
  });

  return createdReceipt;
}

export async function getTransactionReceipt(id: number): Promise<Receipt> {
  const transaction = transactionRepo.findTransactionById(id);
  if (!transaction) {
    throw new AppError(`Transaksi dengan ID ${id} tidak ditemukan`, 404, "TRANSACTION_NOT_FOUND");
  }

  const dateObj = new Date(transaction.created_at);
  const totalQty = transaction.items.reduce((acc, curr) => acc + curr.quantity, 0);

  let discountPercent = 0;
  if (transaction.subtotal > 0 && transaction.discount_amount > 0) {
    discountPercent = Math.round((transaction.discount_amount / transaction.subtotal) * 100);
  }

  return {
    id: transaction.id,
    code: transaction.code,
    queueNumber: transaction.queue_number || "No 0-1 (antrean/urutan)",
    storeName: "nama toko",
    storeAddress: "alamat toko",
    storePhone: "no telp +62012345678910",
    customerName: transaction.customer_name || "qina (pelanggan)",
    tableNumber: transaction.table_number || "-",
    cashierName: transaction.cashier_name || "caitly(kasir)",
    paymentMethod: transaction.payment_method || "CASH",
    status: transaction.status,
    subtotal: transaction.subtotal || transaction.total,
    voucherCode: transaction.voucher_code,
    discountPercent,
    discountAmount: transaction.discount_amount,
    total: transaction.total,
    paidAmount: transaction.paid_amount,
    change: transaction.change,
    totalQty,
    createdAt: transaction.created_at,
    formattedDate: dateObj.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    }),
    formattedTime: dateObj.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }),
    items: transaction.items.map((item) => ({
      id: item.id,
      productId: item.product_id ?? 0,
      name: item.product_name ?? "Produk Dihapus",
      unit: item.unit ?? "pcs",
      price: item.price,
      costPrice: item.cost_price ?? 0,
      quantity: item.quantity,
      subtotal: item.subtotal,
    })),
  };
}

export async function getTransactions(): Promise<transactionRepo.TransactionRecord[]> {
  return transactionRepo.findTransactions();
}

/**
 * Pemesanan Makanan oleh Pelanggan (POV Pembeli)
 * Status awal: 'PENDING' (Menunggu pembayaran tunai di kasir)
 */
export async function createCustomerOrder(
  input: CustomerOrderInput
): Promise<Receipt> {
  const customerName = input.customerName?.trim() || "Pelanggan";
  const tableNumber = input.tableNumber?.trim() || "-";

  // Idempotensi: Cegah pesanan ganda/spam dalam tempo cepat (8 detik terakhir)
  const recentOrder = transactionRepo.findRecentPendingOrder(customerName, tableNumber);
  if (recentOrder) {
    const queueNumber = recentOrder.queue_number || "No 0-1";
    const dateObj = new Date(recentOrder.created_at);
    const totalQty = recentOrder.items.reduce((acc, cur) => acc + cur.quantity, 0);

    return {
      id: recentOrder.id,
      code: recentOrder.code,
      queueNumber,
      storeName: "nama toko",
      storeAddress: "alamat toko",
      storePhone: "no telp +620****8910",
      customerName: recentOrder.customer_name || "Pelanggan",
      tableNumber: recentOrder.table_number || "-",
      cashierName: recentOrder.cashier_name || "Menunggu Kasir",
      paymentMethod: recentOrder.payment_method || "CASH",
      status: recentOrder.status,
      subtotal: recentOrder.subtotal,
      discountPercent: 0,
      discountAmount: recentOrder.discount_amount,
      total: recentOrder.total,
      paidAmount: recentOrder.paid_amount,
      change: recentOrder.change,
      totalQty,
      createdAt: recentOrder.created_at,
      formattedDate: dateObj.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
      }),
      formattedTime: recentOrder.created_at.slice(11, 16),
      voucherCode: recentOrder.voucher_code,
      items: recentOrder.items.map((i) => ({
        id: i.id,
        productId: i.product_id || 0,
        name: i.product_name || "Item",
        unit: i.unit || "pcs",
        price: i.price,
        costPrice: i.cost_price,
        quantity: i.quantity,
        subtotal: i.subtotal,
      })),
    };
  }

  const consolidatedItems = new Map<number, number>();
  for (const item of input.items) {
    const currentQty = consolidatedItems.get(item.productId) ?? 0;
    consolidatedItems.set(item.productId, currentQty + item.quantity);
  }

  interface PreparedItem {
    productId: number;
    name: string;
    unit: string;
    price: number;
    costPrice: number;
    quantity: number;
    subtotal: number;
  }

  const preparedItems: PreparedItem[] = [];
  let calculatedSubtotal = 0;
  let totalQty = 0;

  for (const [productId, quantity] of consolidatedItems.entries()) {
    const product = productRepo.findProductById(productId);
    if (!product) {
      throw new AppError(`Produk dengan ID ${productId} tidak ditemukan`, 404, "PRODUCT_NOT_FOUND");
    }

    if (product.stock < quantity) {
      throw new AppError(
        `Stok menu '${product.name}' tidak mencukupi (sisa: ${product.stock}, diminta: ${quantity})`,
        409,
        "INSUFFICIENT_STOCK"
      );
    }

    const subtotal = product.price * quantity;
    calculatedSubtotal += subtotal;
    totalQty += quantity;

    preparedItems.push({
      productId,
      name: product.name,
      unit: product.unit || "pcs",
      price: product.price,
      costPrice: product.cost_price || 0,
      quantity,
      subtotal,
    });
  }

  let discountAmount = 0;
  let discountPercent = 0;
  let validatedVoucher: voucherRepo.VoucherRecord | null = null;

  if (input.voucherCode && input.voucherCode.trim() !== "") {
    const vCode = input.voucherCode.trim();
    validatedVoucher = voucherRepo.findVoucherByCode(vCode);

    if (!validatedVoucher) {
      throw new AppError(`Voucher '${vCode}' tidak ditemukan`, 404, "VOUCHER_NOT_FOUND");
    }

    if (validatedVoucher.stock <= 0) {
      throw new AppError(`Voucher '${vCode}' sudah habis kuotanya`, 400, "VOUCHER_OUT_OF_STOCK");
    }

    if (calculatedSubtotal < validatedVoucher.min_purchase) {
      throw new AppError(
        `Minimal belanja untuk voucher ini adalah Rp ${validatedVoucher.min_purchase.toLocaleString("id-ID")}`,
        400,
        "MIN_PURCHASE_NOT_MET"
      );
    }

    if (validatedVoucher.discount_type === "PERCENT") {
      discountPercent = validatedVoucher.discount_value;
      discountAmount = Math.round((calculatedSubtotal * discountPercent) / 100);
    } else {
      discountAmount = validatedVoucher.discount_value;
      discountPercent = calculatedSubtotal > 0 ? Math.round((discountAmount / calculatedSubtotal) * 100) : 0;
    }

    if (discountAmount > calculatedSubtotal) {
      discountAmount = calculatedSubtotal;
    }
  }

  const finalTotal = Math.max(0, calculatedSubtotal - discountAmount);
  const code = generateTransactionCode();
  const todayTxCount = transactionRepo.countTransactionsToday();
  const queueNumber = `No 0-${todayTxCount + 1} (antrean/urutan)`;

  const createdOrder = runTransaction<Receipt>(() => {
    const transactionId = transactionRepo.insertTransaction({
      code,
      queueNumber,
      customerName: input.customerName || "qina (pelanggan)",
      tableNumber: input.tableNumber || "-",
      cashierName: "Menunggu Kasir",
      paymentMethod: "CASH",
      status: "PENDING",
      subtotal: calculatedSubtotal,
      voucherCode: validatedVoucher ? validatedVoucher.code : null,
      discountAmount,
      total: finalTotal,
      paidAmount: 0,
      change: 0,
    });

    const receiptItems: ReceiptItem[] = [];
    for (const item of preparedItems) {
      const itemId = transactionRepo.insertTransactionItem({
        transactionId,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
        costPrice: item.costPrice,
        subtotal: item.subtotal,
      });

      receiptItems.push({
        id: itemId,
        productId: item.productId,
        name: item.name,
        unit: item.unit,
        price: item.price,
        costPrice: item.costPrice,
        quantity: item.quantity,
        subtotal: item.subtotal,
      });
    }

    const txRecord = transactionRepo.findTransactionById(transactionId);
    const createdAt = txRecord?.created_at ?? new Date().toISOString();
    const dateObj = new Date(createdAt);

    return {
      id: transactionId,
      code,
      queueNumber,
      storeName: "nama toko",
      storeAddress: "alamat toko",
      storePhone: "no telp +62012345678910",
      customerName: input.customerName || "qina (pelanggan)",
      tableNumber: input.tableNumber || "-",
      cashierName: "Menunggu Kasir",
      paymentMethod: "CASH",
      status: "PENDING",
      subtotal: calculatedSubtotal,
      voucherCode: validatedVoucher ? validatedVoucher.code : null,
      discountPercent,
      discountAmount,
      total: finalTotal,
      paidAmount: 0,
      change: 0,
      totalQty,
      createdAt,
      formattedDate: dateObj.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
      }),
      formattedTime: dateObj.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }),
      items: receiptItems,
    };
  });

  return createdOrder;
}

/**
 * Pengurus Kasir Memproses & Mengonfirmasi Pembayaran Tunai (POV Kasir)
 */
export async function confirmCashierPayment(
  transactionId: number,
  input: ConfirmPaymentInput,
  cashierName?: string
): Promise<Receipt> {
  const transaction = transactionRepo.findTransactionById(transactionId);
  if (!transaction) {
    throw new AppError(`Pesanan dengan ID ${transactionId} tidak ditemukan`, 404, "ORDER_NOT_FOUND");
  }

  if (transaction.status === "PAID") {
    throw new AppError("Pesanan ini sudah lunas dibayar sebelumnya", 400, "ALREADY_PAID");
  }

  if (input.paidAmount < transaction.total) {
    throw new AppError(
      `Nominal pembayaran tunai kurang. Total tagihan: Rp ${transaction.total.toLocaleString("id-ID")}, Diberikan: Rp ${input.paidAmount.toLocaleString("id-ID")}`,
      400,
      "INSUFFICIENT_PAYMENT"
    );
  }

  const change = input.paidAmount - transaction.total;
  const activeCashier = cashierName || "caitly(kasir)";

  runTransaction(() => {
    // 1. Potong stok setiap produk di pesanan secara aman
    for (const item of transaction.items) {
      if (item.product_id) {
        const stockUpdated = productRepo.decreaseProductStock(item.product_id, item.quantity);
        if (!stockUpdated) {
          throw new AppError(
            `Gagal memotong stok untuk '${item.product_name}' karena sisa stok tidak mencukupi`,
            409,
            "INSUFFICIENT_STOCK"
          );
        }
      }
    }

    // 2. Potong kuota voucher jika dipakai
    if (transaction.voucher_code) {
      const v = voucherRepo.findVoucherByCode(transaction.voucher_code);
      if (v) {
        voucherRepo.decreaseVoucherStock(v.id);
      }
    }

    // 3. Update status pesanan jadi PROCESSING (Pembayaran cash diterima, pesanan disiapkan di dapur)
    transactionRepo.updateTransactionToPaid(
      transaction.id,
      input.paidAmount,
      change,
      activeCashier,
      "PROCESSING"
    );
  });

  return getTransactionReceipt(transaction.id);
}

export async function setOrderReady(id: number): Promise<Receipt> {
  const transaction = transactionRepo.findTransactionById(id);
  if (!transaction) {
    throw new AppError(`Pesanan dengan ID ${id} tidak ditemukan`, 404, "ORDER_NOT_FOUND");
  }

  transactionRepo.updateTransactionStatus(id, "READY");
  return getTransactionReceipt(id);
}

export async function setOrderCompleted(id: number): Promise<Receipt> {
  const transaction = transactionRepo.findTransactionById(id);
  if (!transaction) {
    throw new AppError(`Pesanan dengan ID ${id} tidak ditemukan`, 404, "ORDER_NOT_FOUND");
  }

  transactionRepo.updateTransactionStatus(id, "PAID");
  return getTransactionReceipt(id);
}

export async function getActiveOrders(): Promise<transactionRepo.TransactionRecord[]> {
  return transactionRepo.findActiveOrders();
}

export async function getPendingOrders(): Promise<transactionRepo.TransactionRecord[]> {
  return transactionRepo.findPendingTransactions();
}