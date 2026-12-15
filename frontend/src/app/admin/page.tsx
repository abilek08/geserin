"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package,
  BarChart3,
  Ticket,
  Users,
  History,
  LogOut,
  Moon,
  Sun,
  Menu,
  X,
  ExternalLink,
  ShieldAlert,
  Settings,
} from "lucide-react";
import { api, TokenStorage } from "@/lib/api";
import type { User } from "@/lib/types";
import LoginScreen from "@/components/LoginScreen";
import StokView from "@/components/views/StokView";
import GrafikView from "@/components/views/GrafikView";
import VoucherView from "@/components/views/VoucherView";
import UsersView from "@/components/views/UsersView";
import RiwayatView from "@/components/views/RiwayatView";

import PengaturanView from "@/components/views/PengaturanView";

type AdminTab = "stok" | "grafik" | "voucher" | "users" | "riwayat" | "pengaturan";

export default function AdminPortalPage() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>("stok");
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [roleError, setRoleError] = useState("");

  useEffect(() => {
    const savedTheme = localStorage.getItem("geserin_theme");
    const isDark = savedTheme === "dark";
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);

    const token = TokenStorage.get();
    const cachedUser = TokenStorage.getUser();
    if (token && cachedUser) {
      if (cachedUser.role !== "admin") {
        setRoleError("Akun kasir tidak diizinkan masuk ke Portal Administrator.");
        TokenStorage.remove();
        setUser(null);
        setCheckingAuth(false);
        return;
      }

      setUser(cachedUser);
      api
        .me()
        .then((freshUser) => {
          if (freshUser.role !== "admin") {
            setRoleError("Akses ditolak: Akun ini bukan Administrator.");
            TokenStorage.remove();
            setUser(null);
            return;
          }
          setUser(freshUser);
          TokenStorage.setUser(freshUser);
        })
        .catch(() => {
          TokenStorage.remove();
          setUser(null);
        })
        .finally(() => setCheckingAuth(false));
    } else {
      setCheckingAuth(false);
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

  const handleLoginSuccess = (loggedInUser: User) => {
    if (loggedInUser.role !== "admin") {
      setRoleError(
        "Akses Ditolak: Akun kasir hanya dapat mengakses Portal Kasir (kasir.abilex.my.id)."
      );
      TokenStorage.remove();
      setUser(null);
      return;
    }
    setRoleError("");
    setUser(loggedInUser);
    setActiveTab("stok");
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore logout error
    } finally {
      TokenStorage.remove();
      setUser(null);
      setActiveTab("stok");
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-950 text-sm text-gray-500">
        Memuat Portal Administrator...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen relative">
        <div className="absolute top-4 left-4 z-10">
          <span className="px-2.5 py-1 rounded bg-red-600 text-white font-mono text-xs font-bold uppercase tracking-wider">
            Portal Administrator
          </span>
        </div>

        {roleError && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-md w-full px-4">
            <div className="p-4 bg-red-50 dark:bg-red-950/80 border-2 border-red-500 rounded-xl text-red-800 dark:text-red-200 text-sm shadow-xl flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 flex-shrink-0 text-red-600 mt-0.5" />
              <div className="space-y-2">
                <p className="font-semibold">{roleError}</p>
                <div className="pt-1">
                  <Link
                    href="/kasir"
                    className="inline-block px-3 py-1.5 bg-black text-white dark:bg-white dark:text-black rounded-lg text-xs font-bold uppercase tracking-wider hover:opacity-90"
                  >
                    Buka Portal Kasir ➔
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        <LoginScreen
          onLoginSuccess={handleLoginSuccess}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />
      </div>
    );
  }

  const shift = TokenStorage.getShift();

  return (
    <div className="min-h-screen flex flex-col md:flex-row relative bg-white dark:bg-gray-950 text-black dark:text-white">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
        />
      )}

      {/* Sidebar Admin */}
      <aside
        className={`fixed md:static inset-y-0 left-0 w-72 max-w-[85vw] border-r border-gray-300 dark:border-gray-700 flex flex-col justify-between bg-white dark:bg-gray-900 select-none z-50 flex-shrink-0 transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div>
          <div className="border-b border-gray-300 dark:border-gray-700 p-4 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-red-600 dark:text-red-400 font-bold">
                • Manajemen &amp; Kontrol Toko
              </span>
              <h2 className="font-sans text-xl font-bold uppercase tracking-tight">
                Administrator
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg border border-gray-300 dark:border-gray-700 md:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex flex-col">
            <button
              type="button"
              onClick={() => {
                setActiveTab("stok");
                setSidebarOpen(false);
              }}
              className={`border-b border-gray-300 dark:border-gray-700 px-5 py-3.5 text-left font-sans text-sm transition-colors flex items-center justify-between ${
                activeTab === "stok"
                  ? "bg-black text-white dark:bg-white dark:text-black font-semibold"
                  : "hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Package className="w-4 h-4" />
                <span>Stok &amp; Inventaris</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("grafik");
                setSidebarOpen(false);
              }}
              className={`border-b border-gray-300 dark:border-gray-700 px-5 py-3.5 text-left font-sans text-sm transition-colors flex items-center justify-between ${
                activeTab === "grafik"
                  ? "bg-black text-white dark:bg-white dark:text-black font-semibold"
                  : "hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4" />
                <span>Laporan &amp; Grafik</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("voucher");
                setSidebarOpen(false);
              }}
              className={`border-b border-gray-300 dark:border-gray-700 px-5 py-3.5 text-left font-sans text-sm transition-colors flex items-center justify-between ${
                activeTab === "voucher"
                  ? "bg-black text-white dark:bg-white dark:text-black font-semibold"
                  : "hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Ticket className="w-4 h-4" />
                <span>Kelola Voucher</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("users");
                setSidebarOpen(false);
              }}
              className={`border-b border-gray-300 dark:border-gray-700 px-5 py-3.5 text-left font-sans text-sm transition-colors flex items-center justify-between ${
                activeTab === "users"
                  ? "bg-black text-white dark:bg-white dark:text-black font-semibold"
                  : "hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Users className="w-4 h-4" />
                <span>Kelola Pengguna</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("riwayat");
                setSidebarOpen(false);
              }}
              className={`border-b border-gray-300 dark:border-gray-700 px-5 py-3.5 text-left font-sans text-sm transition-colors flex items-center justify-between ${
                activeTab === "riwayat"
                  ? "bg-black text-white dark:bg-white dark:text-black font-semibold"
                  : "hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <History className="w-4 h-4" />
                <span>Audit Riwayat Transaksi</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("pengaturan");
                setSidebarOpen(false);
              }}
              className={`border-b border-gray-300 dark:border-gray-700 px-5 py-3.5 text-left font-sans text-sm transition-colors flex items-center justify-between ${
                activeTab === "pengaturan"
                  ? "bg-black text-white dark:bg-white dark:text-black font-semibold"
                  : "hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Settings className="w-4 h-4" />
                <span>Pengaturan Toko</span>
              </span>
            </button>

            <Link
              href="/kasir"
              target="_blank"
              className="border-b border-gray-300 dark:border-gray-700 px-5 py-3.5 text-left font-sans text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors flex items-center justify-between text-blue-700 dark:text-blue-400 font-medium"
            >
              <span className="flex items-center gap-2.5">
                <ExternalLink className="w-4 h-4" />
                <span>Buka Portal Kasir</span>
              </span>
            </Link>
          </nav>
        </div>

        {/* User Info & Controls */}
        <div className="p-4 border-t border-gray-300 dark:border-gray-700 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold">{user.name || user.full_name || user.username}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                @{user.username} · {user.role.toUpperCase()}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="p-2 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
              title="Ganti Tema"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-yellow-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 border border-red-500 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden border-b border-gray-300 dark:border-gray-700 p-4 flex items-center justify-between bg-white dark:bg-gray-900 sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg border border-gray-300 dark:border-gray-700"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-sm uppercase">Portal Admin</span>
          <button
            type="button"
            onClick={toggleDarkMode}
            className="p-2 rounded-lg border border-gray-300 dark:border-gray-700"
          >
            {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === "stok" && <StokView />}
          {activeTab === "grafik" && <GrafikView />}
          {activeTab === "voucher" && <VoucherView />}
          {activeTab === "users" && <UsersView />}
          {activeTab === "riwayat" && <RiwayatView />}
          {activeTab === "pengaturan" && (
            <PengaturanView
              darkMode={darkMode}
              onToggleDarkMode={toggleDarkMode}
            />
          )}
        </main>
      </div>
    </div>
  );
}
