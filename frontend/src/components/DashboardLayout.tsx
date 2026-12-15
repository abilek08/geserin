"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LogOut,
  Menu,
  Moon,
  Sun,
  X,
  ShoppingBag,
  Users,
  Package,
  BarChart3,
  Ticket,
  History,
  ExternalLink,
  Settings,
} from "lucide-react";
import { TokenStorage } from "@/lib/api";
import type { User } from "@/lib/types";

export type DashboardTab =
  | "kasir"
  | "users"
  | "stok"
  | "grafik"
  | "voucher"
  | "riwayat"
  | "pengaturan";

interface DashboardLayoutProps {
  user: User;
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  onLogout: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  children: React.ReactNode;
}

export default function DashboardLayout({
  user,
  activeTab,
  onTabChange,
  onLogout,
  darkMode,
  onToggleDarkMode,
  children,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const shift = TokenStorage.getShift();

  const navItems: Array<{
    id: DashboardTab;
    label: string;
    adminOnly?: boolean;
    icon: React.ReactNode;
  }> = [
    { id: "kasir", label: "Menu & Kasir", icon: <ShoppingBag className="w-4 h-4" /> },
    {
      id: "users",
      label: "Kelola Pengguna",
      adminOnly: true,
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: "stok",
      label: "Data Stok & Inventaris",
      adminOnly: true,
      icon: <Package className="w-4 h-4" />,
    },
    {
      id: "grafik",
      label: "Laporan & Grafik",
      adminOnly: true,
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      id: "voucher",
      label: "Kelola Voucher",
      adminOnly: true,
      icon: <Ticket className="w-4 h-4" />,
    },
    { id: "riwayat", label: "Riwayat Transaksi", icon: <History className="w-4 h-4" /> },
    { id: "pengaturan", label: "Pengaturan", icon: <Settings className="w-4 h-4" /> },
  ];

  const visibleItems = navItems.filter(
    (item) => !item.adminOnly || user.role === "admin"
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row relative bg-white dark:bg-gray-950 text-black dark:text-white">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:static inset-y-0 left-0 w-72 max-w-[85vw] border-r border-gray-300 dark:border-gray-700 flex flex-col justify-between bg-white dark:bg-gray-900 select-none z-50 flex-shrink-0 transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div>
          <div className="border-b border-gray-300 dark:border-gray-700 p-4 flex items-center justify-between">
            <h2 className="font-sans text-xl lg:text-2xl font-bold uppercase tracking-tight">
              Dashboard POS
            </h2>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg border border-gray-300 dark:border-gray-700 md:hidden"
              title="Tutup Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex flex-col">
            {visibleItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onTabChange(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`border-b border-gray-300 dark:border-gray-700 px-5 py-3.5 text-left font-sans text-sm transition-colors flex items-center justify-between ${
                    isActive
                      ? "bg-black text-white dark:bg-white dark:text-black font-semibold"
                      : "hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.adminOnly && (
                    <span
                      className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
                        isActive
                          ? "bg-white text-black dark:bg-black dark:text-white"
                          : "bg-black text-white dark:bg-white dark:text-black"
                      }`}
                    >
                      Admin
                    </span>
                  )}
                </button>
              );
            })}

            <Link
              href="/pesan"
              target="_blank"
              className="border-b border-gray-300 dark:border-gray-700 px-5 py-3.5 text-left font-sans text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-medium"
            >
              <span className="flex items-center gap-2.5">
                <ExternalLink className="w-4 h-4" />
                <span>Halaman Self-Order</span>
              </span>
            </Link>
          </nav>
        </div>

        {/* User Info & Controls */}
        <div className="p-4 border-t border-gray-300 dark:border-gray-700 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold">{user.name}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                @{user.username} · {user.role.toUpperCase()} · {shift}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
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
            onClick={onLogout}
            className="w-full py-2 px-3 border border-red-500 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden border-b border-gray-300 dark:border-gray-700 p-4 flex items-center justify-between bg-white dark:bg-gray-900">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg border border-gray-300 dark:border-gray-700"
            title="Buka Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-serif-pos text-xl lowercase">geserin pos</span>
          <span className="text-xs font-mono px-2 py-1 rounded bg-black text-white dark:bg-white dark:text-black">
            {shift}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
