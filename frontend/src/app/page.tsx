"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  ShieldCheck,
  Smartphone,
  ExternalLink,
  Moon,
  Sun,
  Store,
} from "lucide-react";
import AdminPortalPage from "./admin/page";
import KasirPortalPage from "./kasir/page";
import OrderPage from "./order/page";

export default function RootDispatcherPage() {
  const [subdomainMode, setSubdomainMode] = useState<
    "admin" | "kasir" | "order" | "hub" | null
  >(null);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("geserin_theme");
    const isDark = savedTheme === "dark";
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);

    if (typeof window !== "undefined") {
      const host = window.location.hostname.toLowerCase();
      if (host.startsWith("admin.")) {
        setSubdomainMode("admin");
      } else if (host.startsWith("kasir.")) {
        setSubdomainMode("kasir");
      } else if (
        host.startsWith("order.") ||
        host.startsWith("menu.") ||
        host.startsWith("pesan.") ||
        host.startsWith("shop.")
      ) {
        setSubdomainMode("order");
      } else {
        setSubdomainMode("hub");
      }
    }
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("geserin_theme", next ? "dark" : "light");
      return next;
    });
  };

  if (subdomainMode === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-950 text-sm text-gray-500">
        Menghubungkan ke sistem...
      </div>
    );
  }

  if (subdomainMode === "admin") {
    return <AdminPortalPage />;
  }

  if (subdomainMode === "kasir") {
    return <KasirPortalPage />;
  }

  if (subdomainMode === "order") {
    return <OrderPage />;
  }

  // Gateway Hub (untuk localhost, LAN, atau domain utama)
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-950 text-black dark:text-white flex flex-col justify-between p-6 sm:p-12">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between pb-6 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-black text-white dark:bg-white dark:text-black flex items-center justify-center font-serif-pos text-xl font-bold">
            G
          </div>
          <div>
            <h1 className="font-serif-pos text-2xl lowercase tracking-tight leading-none">
              geserin
            </h1>
            <p className="text-[10px] uppercase tracking-widest text-gray-400 font-mono mt-0.5">
              POS &amp; Multi-Portal Ecosystem
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleDarkMode}
          className="p-2.5 rounded-xl border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title="Ganti Tema"
        >
          {darkMode ? (
            <Sun className="w-4 h-4 text-yellow-400" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>
      </header>

      {/* Main Hub Content */}
      <main className="max-w-5xl w-full mx-auto my-auto py-12">
        <div className="text-center max-w-xl mx-auto mb-12 space-y-3">
          <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold uppercase tracking-wider font-mono">
            Sistem Aktif &amp; Terhubung
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Pilih Portal Akses
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Akses portal sesuai peran Anda dalam operasional toko dan restoran.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Kasir POS */}
          <Link
            href="/kasir"
            className="group p-6 bg-white dark:bg-gray-900 border-2 border-gray-200 dark:border-gray-800 hover:border-black dark:hover:border-white rounded-2xl transition-all shadow-sm hover:shadow-md flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  kasir.abilex.my.id
                </span>
                <h3 className="text-xl font-bold mt-1">Portal Kasir</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
                  Mesin kasir POS, penerimaan pesanan meja pelanggan, konfirmasi pembayaran tunai/QRIS, dan cetak struk nota.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs font-bold uppercase tracking-wider">
              <span>Masuk Kasir</span>
              <span className="group-hover:translate-x-1 transition-transform">➔</span>
            </div>
          </Link>

          {/* Card 2: Administrator */}
          <Link
            href="/admin"
            className="group p-6 bg-white dark:bg-gray-900 border-2 border-gray-200 dark:border-gray-800 hover:border-black dark:hover:border-white rounded-2xl transition-all shadow-sm hover:shadow-md flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                  admin.abilex.my.id
                </span>
                <h3 className="text-xl font-bold mt-1">Administrator</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
                  Manajemen penuh: kontrol inventaris &amp; stok barang, grafik omset penjualan, kelola kode voucher diskon, dan pengguna.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs font-bold uppercase tracking-wider">
              <span>Masuk Admin</span>
              <span className="group-hover:translate-x-1 transition-transform">➔</span>
            </div>
          </Link>

          {/* Card 3: Self-Order Pelanggan */}
          <Link
            href="/order"
            className="group p-6 bg-white dark:bg-gray-900 border-2 border-gray-200 dark:border-gray-800 hover:border-black dark:hover:border-white rounded-2xl transition-all shadow-sm hover:shadow-md flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  order.abilex.my.id
                </span>
                <h3 className="text-xl font-bold mt-1">Pesan Makanan</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
                  Pemesanan mandiri meja makan (Self-Order tanpa login). Pelanggan memilih menu, kirim pesanan, dan pantau status masak.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs font-bold uppercase tracking-wider">
              <span>Buka Menu</span>
              <span className="group-hover:translate-x-1 transition-transform">➔</span>
            </div>
          </Link>
        </div>

        {/* Info Endpoint Card */}
        <div className="mt-10 p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-mono">
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-gray-500" />
            <span className="text-gray-500">Backend REST API:</span>
            <span className="font-bold text-gray-900 dark:text-gray-100">https://api.abilex.my.id/api/v1</span>
          </div>
          <div className="text-gray-400">
            Cloudflare Tunnel: Active (SIN Datacenter)
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto pt-6 border-t border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-400 gap-2">
        <span>GESERIN POS &amp; Resto Engine v1.0</span>
        <span>Node.js native SQLite · Express 5 · Next.js 15</span>
      </footer>
    </div>
  );
}
