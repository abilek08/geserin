"use client";

import { useEffect, useState } from "react";
import {
  ShoppingBag,
  Plus,
  Minus,
  CheckCircle2,
  Clock,
  ChefHat,
  Utensils,
  RefreshCw,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { Product, Transaction } from "@/lib/types";

interface OrderCartItem {
  product: Product;
  quantity: number;
}

function playReadyChime() {
  try {
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Nada 1: D5 (587.33 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.25, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.8);

    // Nada 2: A5 (880 Hz) - 0.2 detik kemudian
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(880, now + 0.2);
    gain2.gain.setValueAtTime(0.3, now + 0.2);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.2);
    osc2.stop(now + 1.2);
  } catch (err) {
    console.warn("Audio chime error:", err);
  }
}

export default function OrderPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<OrderCartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<Transaction | null>(null);
  const [orderStatus, setOrderStatus] = useState<string>("PENDING");
  const [prevStatus, setPrevStatus] = useState<string>("PENDING");
  const [error, setError] = useState("");

  const loadMenu = () => {
    setLoading(true);
    api
      .getProducts()
      .then((data) => setProducts(data || []))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Gagal memuat menu.")
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMenu();
  }, []);

  // Polling status pesanan saat order aktif
  useEffect(() => {
    if (!submittedOrder) return;

    setOrderStatus(submittedOrder.status || "PENDING");
    const interval = setInterval(async () => {
      try {
        const fresh = await api.getOrderStatus(submittedOrder.id);
        if (fresh) {
          if (fresh.status === "READY" && prevStatus !== "READY") {
            playReadyChime();
          }
          setPrevStatus(fresh.status);
          setOrderStatus(fresh.status);
          setSubmittedOrder(fresh);
        }
      } catch {
        // ignore polling error
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [submittedOrder?.id, prevStatus]);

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
        .filter((x): x is OrderCartItem => x !== null)
    );
  };

  const total = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setError("");
    try {
      const tx = await api.createCustomerOrder({
        items: cart.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
        })),
        customerName: customerName.trim(),
        tableNumber: tableNumber.trim() || undefined,
      });
      setSubmittedOrder(tx);
      setOrderStatus(tx.status || "PENDING");
      setCart([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim pesanan.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedOrder) {
    // Tentukan tahap stepper: 1 (Pesan), 2 (Bayar Cash), 3 (Dimasak), 4 (Siap)
    let currentStep = 1;
    if (orderStatus === "PENDING") currentStep = 2;
    else if (orderStatus === "PROCESSING") currentStep = 3;
    else if (orderStatus === "READY" || orderStatus === "PAID") currentStep = 4;

    const progressWidth =
      currentStep === 1
        ? "0%"
        : currentStep === 2
        ? "33%"
        : currentStep === 3
        ? "66%"
        : "100%";

    return (
      <div className="min-h-screen bg-slate-50 dark:bg-gray-950 p-4 sm:p-8 flex items-center justify-center">
        <div className="max-w-2xl w-full space-y-6">
          {/* Stepper Tahapan Pesanan Sesuai Halaman Status Pesanan */}
          <div className="bg-white dark:bg-gray-900 border-2 border-black dark:border-gray-700 rounded-2xl p-6 shadow-md">
            <div className="flex items-center justify-between relative mb-8 px-2">
              {/* Garis Penghubung Stepper */}
              <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-gray-200 dark:bg-gray-800 z-0" />
              <div
                className="absolute left-6 top-1/2 -translate-y-1/2 h-1 bg-black dark:bg-white z-0 transition-all duration-500"
                style={{ width: progressWidth }}
              />

              {/* Step 1: Pesan */}
              <div className="flex flex-col items-center relative z-10">
                <div className="w-10 h-10 rounded-full bg-black text-white dark:bg-white dark:text-black flex items-center justify-center font-bold text-sm shadow">
                  1
                </div>
                <span className="text-[11px] font-bold mt-2 text-black dark:text-white">
                  Pesan
                </span>
              </div>

              {/* Step 2: Bayar Kasir */}
              <div className="flex flex-col items-center relative z-10">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow transition-colors ${
                    currentStep >= 2
                      ? "bg-amber-500 text-white"
                      : "bg-gray-200 dark:bg-gray-800 text-gray-400"
                  }`}
                >
                  2
                </div>
                <span
                  className={`text-[11px] font-bold mt-2 ${
                    currentStep >= 2
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-gray-400"
                  }`}
                >
                  Bayar Cash
                </span>
              </div>

              {/* Step 3: Dimasak */}
              <div className="flex flex-col items-center relative z-10">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow transition-colors ${
                    currentStep >= 3
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 dark:bg-gray-800 text-gray-400"
                  }`}
                >
                  3
                </div>
                <span
                  className={`text-[11px] font-semibold mt-2 ${
                    currentStep >= 3
                      ? "text-blue-600 dark:text-blue-400"
                      : "text-gray-400"
                  }`}
                >
                  Dimasak
                </span>
              </div>

              {/* Step 4: Siap */}
              <div className="flex flex-col items-center relative z-10">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow transition-colors ${
                    currentStep >= 4
                      ? "bg-emerald-600 text-white"
                      : "bg-gray-200 dark:bg-gray-800 text-gray-400"
                  }`}
                >
                  4
                </div>
                <span
                  className={`text-[11px] font-semibold mt-2 ${
                    currentStep >= 4
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-gray-400"
                  }`}
                >
                  Siap Saji
                </span>
              </div>
            </div>

            {/* Banner Status Dinamis */}
            <div
              className={`text-center p-6 rounded-xl border-2 transition-all ${
                orderStatus === "PENDING"
                  ? "border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200"
                  : orderStatus === "PROCESSING"
                  ? "border-blue-400 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200"
                  : "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200"
              }`}
            >
              <div className="text-xs uppercase tracking-widest font-black mb-2 opacity-80">
                STATUS PESANAN
              </div>
              <h2 className="font-serif-pos text-2xl md:text-3xl font-extrabold mb-1">
                {orderStatus === "PENDING"
                  ? "Menunggu Pembayaran di Meja Kasir"
                  : orderStatus === "PROCESSING"
                  ? "Pesanan Sedang Dimasak di Dapur"
                  : orderStatus === "READY"
                  ? "Makanan Siap Saji!"
                  : "Pesanan Telah Selesai Lunas"}
              </h2>
              <p className="text-xs md:text-sm leading-relaxed max-w-lg mx-auto opacity-90">
                {orderStatus === "PENDING"
                  ? "Silakan hampiri meja kasir dan sebutkan Nomor Antrean Anda di bawah ini untuk melakukan pembayaran tunai (Cash)."
                  : orderStatus === "PROCESSING"
                  ? "Pembayaran Anda telah dikonfirmasi kasir. Tim koki kami sedang menyiapkan hidangan hangat Anda."
                  : orderStatus === "READY"
                  ? "Silakan ambil pesanan Anda di meja counter atau tunggu staf kami mengantarkannya ke meja Anda!"
                  : "Terima kasih sudah memesan di GESERIN! Selamat menikmati hidangan Anda."}
              </p>
            </div>
          </div>

          {/* Kartu Besar Nomor Antrean Sesuai Halaman 5 PDF */}
          <div className="bg-black text-white rounded-2xl p-6 sm:p-8 shadow-xl text-center">
            <div className="text-xs font-mono tracking-widest text-gray-400 uppercase">
              NOMOR ANTREAN PESANAN ANDA
            </div>
            <div className="font-serif-pos text-4xl sm:text-5xl font-black my-2 tracking-tight text-white">
              {submittedOrder.code || (submittedOrder.id ? `#${submittedOrder.id}` : "No 0-1 (antrean/urutan)")}
            </div>
            <div className="inline-flex items-center gap-2 bg-zinc-800 px-3 py-1 rounded-full text-xs font-mono text-zinc-300">
              <span>Kode:</span>
              <span>{submittedOrder.invoiceNumber || submittedOrder.code || `#${submittedOrder.id}`}</span>
            </div>
          </div>

          {/* Rincian Pesanan Meja */}
          <div className="bg-white dark:bg-gray-900 border-2 border-black dark:border-gray-700 rounded-2xl p-6 shadow-md space-y-4">
            <h3 className="font-bold text-sm uppercase tracking-wider text-gray-500 border-b border-gray-200 dark:border-gray-800 pb-2">
              Rincian Informasi Pesanan
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-gray-500 block">Nama Pemesan:</span>
                <strong className="text-sm font-bold">{submittedOrder.customerName || "Pelanggan"}</strong>
              </div>
              <div>
                <span className="text-gray-500 block">Nomor Meja:</span>
                <strong className="text-sm font-bold">
                  {submittedOrder.tableNumber && submittedOrder.tableNumber !== "-"
                    ? `Meja ${submittedOrder.tableNumber}`
                    : "Pesan Bawa Pulang (Takeaway)"}
                </strong>
              </div>
              <div>
                <span className="text-gray-500 block">Metode Pembayaran:</span>
                <span className="font-bold">CASH (di Kasir)</span>
              </div>
              <div>
                <span className="text-gray-500 block">Total Tagihan:</span>
                <span className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                  {formatRupiah(submittedOrder.totalAmount)}
                </span>
              </div>
            </div>

            {submittedOrder.items && submittedOrder.items.length > 0 && (
              <div className="border-t border-gray-100 dark:border-gray-800 pt-3">
                <div className="text-xs font-bold text-gray-700 dark:text-gray-300 mb-2">
                  Menu yang Dipesan:
                </div>
                <div className="space-y-1.5 text-xs font-mono">
                  {submittedOrder.items.map((item, idx) => (
                    <div key={item.id || idx} className="flex justify-between">
                      <span>{item.quantity}x {item.productName}</span>
                      <span>{formatRupiah(item.subtotal)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Auto Refresh Indicator & Action */}
          <div className="flex items-center justify-between text-xs text-gray-500 px-2">
            <div className="flex items-center gap-2 font-mono">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>Memperbarui status otomatis tiap 3 detik...</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubmittedOrder(null);
                loadMenu();
              }}
              className="px-4 py-2 bg-black text-white dark:bg-white dark:text-black rounded-xl font-bold hover:opacity-90 transition-opacity"
            >
              Kembali ke Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 p-4 sm:p-8 max-w-5xl mx-auto space-y-6">
      <header className="flex items-center justify-between border-b border-gray-300 dark:border-gray-700 pb-4">
        <div>
          <h1 className="font-serif-pos text-4xl lowercase tracking-tight">
            geserin order
          </h1>
          <p className="text-xs text-gray-500">Pesan langsung dari meja Anda</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadMenu}
            className="p-2 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            title="Muat Ulang Menu"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 text-sm font-semibold px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg">
            <ShoppingBag className="w-4 h-4" />
            <span>{cart.reduce((s, i) => s + i.quantity, 0)} item</span>
          </div>
        </div>
      </header>

      {error && (
        <div className="p-3 rounded-lg border border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Menu Catalog */}
        <div className="md:col-span-2 space-y-4">
          <h2 className="font-bold text-lg">Pilihan Menu</h2>
          {loading ? (
            <div className="py-12 text-center text-sm text-gray-500">
              Memuat daftar menu...
            </div>
          ) : products.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500">
              Belum ada produk tersedia.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {products.map((product) => {
                const inCart = cart.find((i) => i.product.id === product.id);
                const isOutOfStock = product.stock <= 0;

                return (
                  <div
                    key={product.id}
                    className="p-4 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-900 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-sm capitalize">
                          {product.name}
                        </h3>
                        {product.categoryName && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 font-mono">
                            {product.categoryName}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Stok: {product.stock} {product.unit || "pcs"}
                      </p>
                      <p className="text-base font-bold font-mono mt-2">
                        {formatRupiah(product.price)}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800">
                      {isOutOfStock ? (
                        <span className="text-xs text-red-500 font-semibold block text-center py-1">
                          Habis
                        </span>
                      ) : inCart ? (
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => updateQty(product.id, -1)}
                            className="p-1 rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono font-bold text-sm">
                            {inCart.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(product.id, 1)}
                            className="p-1 rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(product)}
                          className="w-full py-1.5 bg-black text-white dark:bg-white dark:text-black rounded-lg text-xs font-semibold hover:opacity-90"
                        >
                          + Tambah
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Order Form & Cart */}
        <div className="space-y-4">
          <div className="p-5 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-900 space-y-4 sticky top-4">
            <h2 className="font-bold text-base">Keranjang &amp; Meja</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Nama Pemesan *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  placeholder="Contoh: Budi"
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-transparent outline-none focus:border-black dark:focus:border-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Nomor Meja *
                </label>
                <input
                  type="text"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  required
                  placeholder="Contoh: 05"
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-transparent outline-none focus:border-black dark:focus:border-white"
                />
              </div>

              {/* Cart List */}
              <div className="border-t border-gray-200 dark:border-gray-800 pt-3 space-y-2 max-h-60 overflow-y-auto">
                {cart.length === 0 ? (
                  <p className="text-xs text-gray-400 py-4 text-center">
                    Keranjang masih kosong.
                  </p>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold capitalize">{item.product.name}</p>
                        <p className="text-gray-400">
                          {item.quantity} x {formatRupiah(item.product.price)}
                        </p>
                      </div>
                      <span className="font-mono font-bold">
                        {formatRupiah(item.product.price * item.quantity)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {/* Total */}
              <div className="border-t border-gray-200 dark:border-gray-800 pt-3 flex items-center justify-between">
                <span className="text-sm font-semibold">Total:</span>
                <span className="font-mono text-lg font-bold">
                  {formatRupiah(total)}
                </span>
              </div>

              <button
                type="submit"
                disabled={cart.length === 0 || submitting}
                className="w-full py-2.5 bg-black text-white dark:bg-white dark:text-black rounded-lg font-semibold text-sm disabled:opacity-40 hover:opacity-90 transition-opacity"
              >
                {submitting ? "Mengirim..." : "Kirim Pesanan"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
