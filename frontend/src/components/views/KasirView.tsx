"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Ticket,
  Clock,
  RefreshCw,
  QrCode,
  CheckCircle2,
  Printer,
  X,
  Banknote,
  ChefHat,
  Utensils,
  Filter,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { Product, Transaction } from "@/lib/types";
import ReceiptModal from "@/components/ReceiptModal";
import QRISModal from "@/components/QRISModal";

interface CartItem {
  product: Product;
  quantity: number;
}

const CATEGORIES = ["Semua", "Makanan", "Minuman", "Snack", "Sembako", "Buah"];

export default function KasirView() {
  const [products, setProducts] = useState<Product[]>([]);
  const [activeOrders, setActiveOrders] = useState<Transaction[]>([]);
  const [kasirSubTab, setKasirSubTab] = useState<"direct" | "queue">("direct");
  const [queueFilter, setQueueFilter] = useState<"all" | "PENDING" | "PROCESSING" | "READY">("all");
  const [queueSearch, setQueueSearch] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "qris">("cash");
  const [paidAmount, setPaidAmount] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [voucherMessage, setVoucherMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Modals state
  const [currentReceipt, setCurrentReceipt] = useState<Transaction | null>(null);
  const [isQRISModalOpen, setIsQRISModalOpen] = useState(false);
  const [payingPendingOrder, setPayingPendingOrder] = useState<Transaction | null>(null);
  const [pendingPaidInput, setPendingPaidInput] = useState("");

  const prevPendingCount = useRef(0);

  // Play two-tone harmonized chime via Web Audio API
  const playChime = useCallback(() => {
    try {
      const AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();

      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0.2, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      };

      playTone(587.33, 0, 0.35); // D5
      playTone(880, 0.15, 0.55);  // A5
    } catch {
      // ignore audio error
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prods, orders] = await Promise.all([
        api.getProducts({ search: search.trim() || undefined }),
        api.getActiveOrders().catch(() => [] as Transaction[]),
      ]);
      setProducts(prods || []);

      const validOrders = orders || [];
      const pendingList = validOrders.filter((o) => o.status === "PENDING");
      if (pendingList.length > prevPendingCount.current) {
        playChime();
      }
      prevPendingCount.current = pendingList.length;
      setActiveOrders(validOrders);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat data.",
      });
    } finally {
      setLoading(false);
    }
  }, [search, playChime]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  // Polling active orders (pending, processing, ready) every 4s
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const orders = await api.getActiveOrders();
        const validOrders = orders || [];
        const pendingList = validOrders.filter((o) => o.status === "PENDING");
        if (pendingList.length > prevPendingCount.current) {
          playChime();
        }
        prevPendingCount.current = pendingList.length;
        setActiveOrders(validOrders);
      } catch {
        // ignore polling error
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [playChime]);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          if (nextQty > item.product.stock) return item;
          return { ...item, quantity: nextQty };
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const filteredProducts = products.filter((p) => {
    if (activeCategory === "Semua") return true;
    return (p.categoryName || "").toLowerCase() === activeCategory.toLowerCase();
  });

  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const total = Math.max(0, subtotal - discountAmount);
  const paidNum = Number(paidAmount || 0);
  const change = Math.max(0, paidNum - total);

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim() || subtotal <= 0) return;
    setVoucherMessage("");
    try {
      const res = await api.validateVoucher({
        code: voucherCode.trim(),
        subtotal,
      });
      setDiscountAmount(res.discountAmount);
      setVoucherMessage(
        `Voucher diterapkan: Diskon ${formatRupiah(res.discountAmount)}`
      );
    } catch (err) {
      setDiscountAmount(0);
      setVoucherMessage(
        err instanceof Error ? err.message : "Voucher tidak valid."
      );
    }
  };

  const processDirectCheckout = async (isQrisConfirmed = false) => {
    if (cart.length === 0) return;
    if (paymentMethod === "cash" && !isQrisConfirmed && paidNum < total) {
      setFeedback({
        type: "error",
        text: `Uang pembayaran tunai (${formatRupiah(paidNum)}) kurang dari total tagihan (${formatRupiah(total)})!`,
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const effectiveMethod = isQrisConfirmed ? "QRIS" : "CASH";
      const effectivePaid = isQrisConfirmed ? total : paidNum;

      const tx = await api.checkout({
        items: cart.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
        })),
        paymentMethod: effectiveMethod,
        paidAmount: effectivePaid,
        voucherCode: discountAmount > 0 ? voucherCode.trim() : undefined,
        customerName: customerName.trim() || undefined,
      });

      setCart([]);
      setCustomerName("");
      setPaidAmount("");
      setVoucherCode("");
      setDiscountAmount(0);
      setVoucherMessage("");
      setIsQRISModalOpen(false);

      // Buka modal struk termal resmi Halaman 5 PDF
      setCurrentReceipt(tx);
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Checkout kasir gagal.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentMethod === "qris") {
      setIsQRISModalOpen(true);
    } else {
      processDirectCheckout(false);
    }
  };

  // Konfirmasi bayar antrean pending order
  const handleOpenPayPending = (order: Transaction) => {
    setPayingPendingOrder(order);
    setPendingPaidInput(String(order.totalAmount));
  };

  const handleConfirmPayPending = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingPendingOrder) return;
    const paidVal = Number(pendingPaidInput || 0);
    if (paidVal < payingPendingOrder.totalAmount) {
      alert(`Uang bayar (${formatRupiah(paidVal)}) kurang dari tagihan (${formatRupiah(payingPendingOrder.totalAmount)})!`);
      return;
    }

    try {
      const receipt = await api.confirmCashierPayment(payingPendingOrder.id, {
        paymentMethod: "CASH",
        paidAmount: paidVal,
      });
      setPayingPendingOrder(null);
      setCurrentReceipt(receipt);
      await loadData();
    } catch (err) {
      alert(`Gagal memproses pembayaran: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleSetReady = async (orderId: number) => {
    try {
      await api.setOrderReady(orderId);
      setFeedback({
        type: "success",
        text: `Pesanan #${orderId} telah ditandai Siap Saji! Notifikasi telah terkirim ke pemesan.`,
      });
      await loadData();
    } catch (err) {
      alert(`Gagal update status: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleSetCompleted = async (orderId: number) => {
    try {
      await api.setOrderCompleted(orderId);
      setFeedback({
        type: "success",
        text: `Pesanan #${orderId} telah selesai dan diserahkan ke pelanggan!`,
      });
      await loadData();
    } catch (err) {
      alert(`Gagal update status: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const filteredActiveOrders = activeOrders.filter((order) => {
    if (queueFilter !== "all" && order.status !== queueFilter) return false;
    if (queueSearch.trim()) {
      const q = queueSearch.trim().toLowerCase();
      const codeMatch = (order.code || "").toLowerCase().includes(q);
      const nameMatch = (order.customerName || "").toLowerCase().includes(q);
      const tableMatch = (order.tableNumber || "").toLowerCase().includes(q);
      const idMatch = String(order.id).includes(q);
      if (!codeMatch && !nameMatch && !tableMatch && !idMatch) return false;
    }
    return true;
  });

  const pendingCount = activeOrders.filter((o) => o.status === "PENDING").length;
  const processingCount = activeOrders.filter((o) => o.status === "PROCESSING").length;
  const readyCount = activeOrders.filter((o) => o.status === "READY").length;

  return (
    <div className="space-y-6 relative">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-pos text-2xl sm:text-3xl font-bold tracking-tight lowercase">
            menu &amp; kasir
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            Terminal kasir POS, antrean pesanan mandiri pelanggan, dan konfirmasi dapur siap saji.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {/* Sub-Tab Bar: Kasir Langsung vs Antrean Pesanan Pembeli (Persis Halaman 2 PDF) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-200 dark:border-gray-800">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setKasirSubTab("direct")}
            className={`px-4 py-2 rounded-lg font-sans font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
              kasirSubTab === "direct"
                ? "bg-black text-white dark:bg-white dark:text-black shadow-sm"
                : "border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
          >
            Terminal Kasir Langsung
          </button>
          <button
            type="button"
            onClick={() => setKasirSubTab("queue")}
            className={`px-4 py-2 rounded-lg font-sans font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
              kasirSubTab === "queue"
                ? "bg-black text-white dark:bg-white dark:text-black shadow-sm"
                : "border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
          >
            <span>Antrean Pesanan Pembeli &amp; Dapur</span>
            {activeOrders.length > 0 && (
              <span className="bg-amber-500 text-black px-1.5 py-0.5 rounded-full text-[10px] font-black">
                {activeOrders.length}
              </span>
            )}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/order"
            target="_blank"
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <span>Buka Menu Pembeli (/order)</span>
            <span>↗</span>
          </a>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-lg border text-xs font-medium ${
            feedback.type === "success"
              ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
              : "border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* TAMPILAN 1: TERMINAL KASIR LANGSUNG */}
      {kasirSubTab === "direct" && (
        <>
          {/* Banner Antrean Pesanan Pelanggan Aktif */}
          {activeOrders.length > 0 && (
            <div className="border-2 border-amber-400 dark:border-amber-600 bg-amber-50/60 dark:bg-amber-950/30 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 font-bold text-sm text-amber-900 dark:text-amber-300">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>
                    Pesanan Aktif ({activeOrders.length} Pesanan: {pendingCount} Menunggu Bayar · {processingCount} Dimasak · {readyCount} Siap)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setKasirSubTab("queue")}
                  className="text-xs font-bold font-mono uppercase text-amber-900 dark:text-amber-200 hover:underline"
                >
                  Kelola Antrean Lengkap ➔
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {activeOrders.slice(0, 3).map((order) => (
                  <div
                    key={order.id}
                    className="p-3.5 bg-white dark:bg-gray-900 border border-amber-200 dark:border-amber-800/60 rounded-xl flex flex-col justify-between gap-3 shadow-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-xs">
                          {order.code || `#${order.id}`}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            order.status === "PENDING"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                              : order.status === "PROCESSING"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"
                          }`}
                        >
                          {order.status === "PENDING"
                            ? "Menunggu Bayar"
                            : order.status === "PROCESSING"
                            ? "Sedang Dimasak"
                            : "Makanan Siap"}
                        </span>
                      </div>
                      <p className="font-bold text-sm mt-1">
                        {order.customerName || "Pelanggan"}{" "}
                        {order.tableNumber && order.tableNumber !== "-"
                          ? `· Meja ${order.tableNumber}`
                          : ""}
                      </p>
                      <p className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {formatRupiah(order.totalAmount)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                      {order.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => handleOpenPayPending(order)}
                          className="flex-1 py-1.5 bg-black text-white dark:bg-white dark:text-black font-bold text-xs rounded-lg hover:opacity-90 cursor-pointer"
                        >
                          Bayar Kasir
                        </button>
                      )}
                      {order.status === "PROCESSING" && (
                        <button
                          type="button"
                          onClick={() => handleSetReady(order.id)}
                          className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                          title="Tandai makanan sudah matang / siap saji"
                        >
                          <ChefHat className="w-3.5 h-3.5" />
                          <span>Makanan Siap Saji</span>
                        </button>
                      )}
                      {order.status === "READY" && (
                        <button
                          type="button"
                          onClick={() => handleSetCompleted(order.id)}
                          className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                          title="Serahkan pesanan ke pelanggan"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Pesanan Selesai</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

      {/* Main POS Interface Grid (Sesuai Halaman 2 PDF) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sisi Kiri: Katalog Produk & Kategori */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          {/* Search Bar & Kategori Pills */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari makanan, minuman, snack..."
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl text-sm outline-none focus:border-black dark:focus:border-white transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-black"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Category Pills Sesuai Mockup */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? "bg-black text-white dark:bg-white dark:text-black shadow-xs"
                        : "bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Product Cards Grid Sesuai Halaman 2 */}
          {loading ? (
            <div className="py-16 text-center text-sm text-gray-500">
              Memuat daftar produk...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 text-center text-sm text-gray-500 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
              Tidak ada produk yang cocok dengan pencarian.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredProducts.map((p) => {
                const isOutOfStock = p.stock <= 0;
                return (
                  <div
                    key={p.id}
                    onClick={() => !isOutOfStock && addToCart(p)}
                    className={`p-3.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 flex flex-col justify-between transition-all select-none cursor-pointer group ${
                      isOutOfStock
                        ? "opacity-50 cursor-not-allowed"
                        : "hover:border-black dark:hover:border-white hover:shadow-sm"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                        <span className="font-mono">{p.categoryName || "Umum"}</span>
                        <span
                          className={`font-semibold ${
                            p.stock <= 5 ? "text-red-500" : "text-gray-500"
                          }`}
                        >
                          Stok: {p.stock} {p.unit || "pcs"}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm group-hover:text-black dark:group-hover:text-white capitalize line-clamp-2">
                        {p.name}
                      </h3>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                      <span className="font-mono font-extrabold text-sm text-black dark:text-white">
                        {formatRupiah(p.price)}
                      </span>
                      <button
                        type="button"
                        disabled={isOutOfStock}
                        className="p-1.5 rounded-lg bg-black text-white dark:bg-white dark:text-black hover:opacity-90 disabled:opacity-30"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sisi Kanan: Keranjang Kasir (Cart Sidebar Sesuai Halaman 2) */}
        <div className="lg:col-span-5 xl:col-span-4 bg-white dark:bg-gray-900 border-2 border-black dark:border-gray-700 rounded-2xl p-5 shadow-sm space-y-4 sticky top-6">
          <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-3">
            <h2 className="font-serif-pos text-xl font-bold lowercase tracking-tight">
              keranjang kasir
            </h2>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
              {cart.reduce((sum, i) => sum + i.quantity, 0)} items
            </span>
          </div>

          {/* Input Pelanggan */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
              Nama Pelanggan (Opsional)
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Contoh: Budi (Meja 04)"
              className="w-full px-3 py-2 bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg text-xs outline-none focus:border-black"
            />
          </div>

          {/* Cart Item List */}
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {cart.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
                Keranjang masih kosong. Klik produk di samping untuk menambah.
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.product.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50 text-xs"
                >
                  <div className="flex-1 pr-2">
                    <p className="font-bold capitalize">{item.product.name}</p>
                    <p className="text-[11px] text-gray-500 font-mono">
                      {formatRupiah(item.product.price)} / {item.product.unit || "pcs"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQty(item.product.id, -1)}
                      className="p-1 rounded bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 hover:bg-gray-100"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-mono font-bold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.product.id, 1)}
                      className="p-1 rounded bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 hover:bg-gray-100"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateQty(item.product.id, -9999)}
                      className="p-1 text-red-500 hover:text-red-700 ml-1"
                      title="Hapus"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Voucher Input */}
          <div className="pt-2 border-t border-gray-200 dark:border-gray-800 space-y-1">
            <label className="block text-[11px] font-semibold text-gray-500 uppercase">
              Kode Promo / Voucher
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                placeholder="kimpul_suka"
                className="flex-1 px-2.5 py-1.5 bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg text-xs font-mono uppercase outline-none focus:border-black"
              />
              <button
                type="button"
                onClick={handleApplyVoucher}
                disabled={!voucherCode.trim() || cart.length === 0}
                className="px-3 py-1.5 bg-black text-white dark:bg-white dark:text-black text-xs font-bold rounded-lg hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                Terapkan
              </button>
            </div>
            {voucherMessage && (
              <p
                className={`text-[11px] mt-1 ${
                  discountAmount > 0 ? "text-emerald-600 font-semibold" : "text-red-500"
                }`}
              >
                {voucherMessage}
              </p>
            )}
          </div>

          {/* Total Breakdown Sesuai Mockup */}
          <div className="space-y-1.5 text-xs font-mono pt-3 border-t border-gray-200 dark:border-gray-800">
            <div className="flex justify-between">
              <span className="font-sans text-gray-500">Sub Total</span>
              <span className="font-bold">{formatRupiah(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span className="font-sans">Diskon Voucher</span>
                <span className="font-bold">-{formatRupiah(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold text-black dark:text-white pt-1 border-t border-gray-200 dark:border-gray-700">
              <span className="font-sans">Total Tagihan</span>
              <span>{formatRupiah(total)}</span>
            </div>
          </div>

          {/* Metode Pembayaran & Input Tunai */}
          <form onSubmit={handleCheckoutSubmit} className="space-y-3 pt-2">
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cash")}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                    paymentMethod === "cash"
                      ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white shadow-xs"
                      : "border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  <span>Tunai (Cash)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("qris")}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                    paymentMethod === "qris"
                      ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white shadow-xs"
                      : "border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  <span>QRIS</span>
                </button>
              </div>
            </div>

            {paymentMethod === "cash" && (
              <div className="space-y-2">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
                    Nominal Uang Tunai Diterima (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    required
                    placeholder={String(total)}
                    className="w-full px-3 py-2 bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg text-sm font-mono font-bold outline-none focus:border-black"
                  />
                </div>

                {/* Quick Cash Buttons */}
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setPaidAmount(String(total))}
                    className="px-2 py-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-[10px] font-semibold rounded"
                  >
                    Uang Pas
                  </button>
                  {[10000, 20000, 50000, 100000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setPaidAmount((prev) => String(Number(prev || 0) + amt))}
                      className="px-2 py-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-[10px] font-semibold rounded"
                    >
                      +{amt / 1000}k
                    </button>
                  ))}
                </div>

                {paidNum > 0 && (
                  <div className="flex justify-between items-center text-xs font-mono font-bold p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <span className="font-sans text-gray-500">Kembalian:</span>
                    <span
                      className={
                        change >= 0 ? "text-emerald-600 text-sm" : "text-red-500"
                      }
                    >
                      {change >= 0 ? formatRupiah(change) : "Kurang Bayar"}
                    </span>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={cart.length === 0 || submitting}
              className="w-full py-3 bg-black text-white dark:bg-white dark:text-black font-bold text-xs uppercase tracking-wider rounded-xl hover:opacity-90 disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {submitting
                  ? "Memproses..."
                  : paymentMethod === "qris"
                  ? "Tampilkan QRIS & Bayar"
                  : "Bayar & Cetak Struk"}
              </span>
            </button>
          </form>

          {/* Watermark Angka Halaman "2" Sesuai Mockup PDF */}
          <div className="text-right text-gray-300 dark:text-gray-700 font-serif-pos text-xs select-none">
            2
          </div>
        </div>
      </div>
      </>
      )}

      {/* TAMPILAN 2: DAFTAR ANTREAN PESANAN PEMBELI & DAPUR (Persis Halaman 2 PDF) */}
      {kasirSubTab === "queue" && (
        <div className="w-full max-w-5xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-4">
            <div>
              <h2 className="font-serif-pos text-2xl font-bold">
                Daftar Antrean Pesanan Pembeli &amp; Dapur
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Pantau pesanan meja masuk, proses pembayaran tunai, dan tandai makanan siap saji untuk diambil pelanggan.
              </p>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="px-3.5 py-2 text-xs font-bold border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shadow-xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Antrean</span>
            </button>
          </div>

          {/* Filter Status Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setQueueFilter("all")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                queueFilter === "all"
                  ? "bg-black text-white dark:bg-white dark:text-black shadow-xs"
                  : "bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              Semua ({activeOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter("PENDING")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                queueFilter === "PENDING"
                  ? "bg-amber-500 text-white shadow-xs"
                  : "bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Menunggu Bayar ({pendingCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter("PROCESSING")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                queueFilter === "PROCESSING"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40"
              }`}
            >
              <ChefHat className="w-3.5 h-3.5" />
              <span>Sedang Dimasak ({processingCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter("READY")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                queueFilter === "READY"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Makanan Siap Saji ({readyCount})</span>
            </button>
          </div>

          {/* Search Bar Antrean */}
          <div className="relative w-full">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queueSearch}
              onChange={(e) => setQueueSearch(e.target.value)}
              placeholder="Cari nomor antrean (contoh: 1, 0-1, 15), nomor meja, atau nama pemesan..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border-2 border-black dark:border-gray-700 bg-white dark:bg-gray-800 text-sm font-semibold outline-none shadow-xs placeholder-gray-400"
            />
            {queueSearch && (
              <button
                type="button"
                onClick={() => setQueueSearch("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black dark:hover:text-white text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* List Kartu Antrean */}
          {filteredActiveOrders.length === 0 ? (
            <div className="text-center py-16 text-gray-400 font-serif-pos border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
              {activeOrders.length === 0
                ? "Belum ada antrean pesanan aktif saat ini. Semua pesanan telah diselesaikan."
                : "Tidak ada pesanan yang sesuai dengan filter pencarian."}
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredActiveOrders.map((ord) => (
                <div
                  key={ord.id}
                  className={`border-2 rounded-xl p-4 sm:p-5 bg-white dark:bg-gray-900 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
                    ord.status === "PENDING"
                      ? "border-amber-300 dark:border-amber-800/80 bg-amber-50/20"
                      : ord.status === "PROCESSING"
                      ? "border-blue-300 dark:border-blue-800/80 bg-blue-50/20"
                      : "border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/20"
                  }`}
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif-pos font-black text-xl text-black dark:text-white">
                        {ord.code || (ord.id ? `#${ord.id}` : "No 0-1")}
                      </span>
                      <span className="text-xs font-mono text-gray-400">
                        #{ord.id}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          ord.status === "PENDING"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300"
                            : ord.status === "PROCESSING"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300"
                        }`}
                      >
                        {ord.status === "PENDING"
                          ? "MENUNGGU BAYAR CASH"
                          : ord.status === "PROCESSING"
                          ? "SEDANG DIMASAK DI DAPUR"
                          : "MAKANAN SIAP SAJI"}
                      </span>
                    </div>

                    <div className="text-xs text-gray-600 dark:text-gray-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>
                        <strong>Pelanggan:</strong> {ord.customerName || "Pelanggan"}
                      </span>
                      <span>•</span>
                      <span>
                        <strong>Meja:</strong> {ord.tableNumber && ord.tableNumber !== "-" ? `Meja ${ord.tableNumber}` : "Bawa Pulang"}
                      </span>
                      <span>•</span>
                      <span>
                        <strong>Waktu:</strong> {new Date(ord.createdAt || Date.now()).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>

                    {ord.items && ord.items.length > 0 && (
                      <div className="pt-2 text-xs font-mono text-gray-700 dark:text-gray-300 flex flex-wrap gap-2">
                        {ord.items.map((i, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded">
                            {i.quantity}x {i.productName}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-end sm:items-center md:items-end lg:items-center justify-between md:justify-end gap-3 border-t md:border-t-0 pt-3 md:pt-0">
                    <div className="text-right">
                      <div className="text-[10px] text-gray-400 uppercase font-bold">Total Tagihan</div>
                      <div className="font-serif-pos font-bold text-lg text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(ord.totalAmount)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {ord.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => handleOpenPayPending(ord)}
                          className="px-4 py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold text-xs uppercase tracking-wider rounded-xl hover:opacity-90 shadow-sm cursor-pointer transition-all active:scale-[0.98]"
                        >
                          Terima Pembayaran Cash
                        </button>
                      )}

                      {ord.status === "PROCESSING" && (
                        <button
                          type="button"
                          onClick={() => handleSetReady(ord.id)}
                          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm cursor-pointer flex items-center gap-2 transition-all active:scale-[0.98]"
                        >
                          <ChefHat className="w-4 h-4" />
                          <span>Tandai Makanan Telah Siap</span>
                        </button>
                      )}

                      {ord.status === "READY" && (
                        <button
                          type="button"
                          onClick={() => handleSetCompleted(ord.id)}
                          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm cursor-pointer flex items-center gap-2 transition-all active:scale-[0.98]"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Pesanan Selesai / Diserahkan</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Cetak Struk Termal Resmi (Halaman 5 PDF) */}
      <ReceiptModal
        receipt={currentReceipt}
        onClose={() => setCurrentReceipt(null)}
      />

      {/* Modal QRIS Interaktif */}
      <QRISModal
        isOpen={isQRISModalOpen}
        amount={total}
        customerName={customerName}
        onSuccess={() => processDirectCheckout(true)}
        onClose={() => setIsQRISModalOpen(false)}
      />

      {/* Modal Konfirmasi Bayar Antrean Meja Pelanggan */}
      {payingPendingOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPayingPendingOrder(null);
          }}
        >
          <div className="bg-white dark:bg-gray-900 border-2 border-black dark:border-gray-700 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-black dark:text-white">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-800 pb-3">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                  Antrean #{payingPendingOrder.id}
                </span>
                <h3 className="font-bold text-lg mt-1">
                  Pembayaran Pesanan Meja
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPayingPendingOrder(null)}
                className="p-1 rounded text-gray-400 hover:text-black dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-1 bg-gray-50 dark:bg-gray-800 p-3 rounded-xl font-mono">
              <div className="flex justify-between">
                <span className="text-gray-500 font-sans">Pemesan:</span>
                <span className="font-bold">
                  {payingPendingOrder.customerName || "Pelanggan"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-sans">Nomor Meja:</span>
                <span className="font-bold">
                  Meja {payingPendingOrder.tableNumber || "-"}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-black dark:text-white pt-2 border-t border-gray-200 dark:border-gray-700 font-mono">
                <span className="font-sans">Total Tagihan:</span>
                <span>{formatRupiah(payingPendingOrder.totalAmount)}</span>
              </div>
            </div>

            <form onSubmit={handleConfirmPayPending} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
                  Nominal Uang Tunai Diterima (Rp)
                </label>
                <input
                  type="number"
                  min={payingPendingOrder.totalAmount}
                  value={pendingPaidInput}
                  onChange={(e) => setPendingPaidInput(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg text-sm font-mono font-bold outline-none focus:border-black"
                />
              </div>

              {Number(pendingPaidInput || 0) >= payingPendingOrder.totalAmount && (
                <div className="flex justify-between items-center text-xs font-mono font-bold p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-lg">
                  <span className="font-sans">Kembalian:</span>
                  <span className="text-sm">
                    {formatRupiah(
                      Number(pendingPaidInput || 0) - payingPendingOrder.totalAmount
                    )}
                  </span>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold text-xs uppercase tracking-wider rounded-xl hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Konfirmasi &amp; Cetak Struk</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPayingPendingOrder(null)}
                  className="px-4 py-2.5 border border-gray-300 dark:border-gray-700 text-xs font-bold rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
