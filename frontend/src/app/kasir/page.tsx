"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  History,
  LogOut,
  Moon,
  Sun,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { api, TokenStorage } from "@/lib/api";
import type { User } from "@/lib/types";
import LoginScreen from "@/components/LoginScreen";
import KasirView from "@/components/views/KasirView";
import RiwayatView from "@/components/views/RiwayatView";

type KasirTab = "kasir" | "riwayat";

export default function KasirPortalPage() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<KasirTab>("kasir");
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("geserin_theme");
    const isDark = savedTheme === "dark";
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);

    const token = TokenStorage.get();
    const cachedUser = TokenStorage.getUser();
    if (token && cachedUser) {
      setUser(cachedUser);
      api
        .me()
        .then((freshUser) => {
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

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore logout error
    } finally {
      TokenStorage.remove();
      setUser(null);
      setActiveTab("kasir");
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-950 text-sm text-gray-500">
        Memuat Portal Kasir...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen relative">
        <div className="absolute top-4 left-4 z-10">
          <span className="px-2.5 py-1 rounded bg-black text-white dark:bg-white dark:text-black font-mono text-xs font-bold uppercase tracking-wider">
            Portal Kasir POS
          </span>
        </div>
        <LoginScreen
          onLoginSuccess={(loggedInUser) => {
            setUser(loggedInUser);
            setActiveTab("kasir");
          }}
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

      {/* Sidebar Kasir */}
      <aside
        className={`fixed md:static inset-y-0 left-0 w-72 max-w-[85vw] border-r border-gray-300 dark:border-gray-700 flex flex-col justify-between bg-white dark:bg-gray-900 select-none z-50 flex-shrink-0 transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div>
          <div className="border-b border-gray-300 dark:border-gray-700 p-4 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-600 dark:text-emerald-400 font-bold">
                • Mode Meja Kasir
              </span>
              <h2 className="font-sans text-xl font-bold uppercase tracking-tight">
                Portal Kasir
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
                setActiveTab("kasir");
                setSidebarOpen(false);
              }}
              className={`border-b border-gray-300 dark:border-gray-700 px-5 py-3.5 text-left font-sans text-sm transition-colors flex items-center justify-between ${
                activeTab === "kasir"
                  ? "bg-black text-white dark:bg-white dark:text-black font-semibold"
                  : "hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4" />
                <span>Menu &amp; Kasir POS</span>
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
                <span>Riwayat Transaksi</span>
              </span>
            </button>

            <Link
              href="/order"
              target="_blank"
              className="border-b border-gray-300 dark:border-gray-700 px-5 py-3.5 text-left font-sans text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-medium"
            >
              <span className="flex items-center gap-2.5">
                <ExternalLink className="w-4 h-4" />
                <span>Buka Self-Order Meja</span>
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
                @{user.username} · {user.role.toUpperCase()} · {shift}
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
            <span>Keluar Kasir</span>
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
          <span className="font-bold text-sm uppercase">Portal Kasir</span>
          <button
            type="button"
            onClick={toggleDarkMode}
            className="p-2 rounded-lg border border-gray-300 dark:border-gray-700"
          >
            {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === "kasir" && <KasirView />}
          {activeTab === "riwayat" && <RiwayatView />}
        </main>
      </div>
    </div>
  );
}
