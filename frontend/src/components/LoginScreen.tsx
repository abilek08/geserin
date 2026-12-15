"use client";

import { useState } from "react";
import { Eye, EyeOff, Moon, Sun, ArrowRight } from "lucide-react";
import { api, TokenStorage } from "@/lib/api";
import type { User } from "@/lib/types";

interface LoginScreenProps {
  onLoginSuccess: (user: User) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const SHIFTS = ["Shift 1", "Shift 2", "Shift 3"];

export default function LoginScreen({
  onLoginSuccess,
  darkMode,
  onToggleDarkMode,
}: LoginScreenProps) {
  const [shiftIndex, setShiftIndex] = useState(0);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const currentShift = SHIFTS[shiftIndex];

  const handleToggleShift = () => {
    const next = (shiftIndex + 1) % SHIFTS.length;
    setShiftIndex(next);
    TokenStorage.setShift(SHIFTS[next]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await api.login({ username: username.trim(), password });
      TokenStorage.set(res.token);
      TokenStorage.setUser(res.user);
      TokenStorage.setShift(currentShift);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Username atau password salah."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-6 sm:p-10 md:p-14 select-none relative bg-white dark:bg-gray-950 text-black dark:text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between w-full max-w-5xl mx-auto">
        <span className="text-xs uppercase tracking-widest text-gray-400 font-mono">
          GESERIN POS v1.0
        </span>
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="p-2 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title="Ganti Tema"
        >
          {darkMode ? (
            <Sun className="w-4 h-4 text-yellow-400" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Center Form */}
      <div className="w-full max-w-2xl mx-auto my-auto py-8">
        <div className="text-center mb-10">
          <h1 className="font-serif-pos text-7xl sm:text-8xl md:text-9xl font-normal tracking-tight text-black dark:text-white lowercase leading-none">
            geserin
          </h1>
          <p className="mt-3 text-xs md:text-sm font-sans text-gray-400 dark:text-gray-500 uppercase tracking-widest font-medium">
            Sistem Mesin Kasir &amp; Administrasi Toko
          </p>
        </div>

        <div className="shadow-sm border-2 border-black dark:border-gray-500 bg-white dark:bg-gray-900">
          <form id="login-form" onSubmit={handleSubmit} className="flex items-stretch">
            {/* Shift Module */}
            <button
              type="button"
              onClick={handleToggleShift}
              className="w-28 sm:w-36 md:w-40 flex flex-col items-center justify-center border-r-2 border-black dark:border-gray-500 p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors focus:outline-none group cursor-pointer"
              title="Klik untuk mengganti shift kerja"
            >
              <span className="font-serif-pos text-2xl sm:text-3xl font-normal lowercase group-hover:scale-105 transition-transform">
                shift
              </span>
              <span className="mt-2 text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-black text-white dark:bg-white dark:text-black shadow-sm">
                {currentShift}
              </span>
              <span className="text-[10px] text-gray-400 mt-1 lowercase font-sans opacity-0 group-hover:opacity-100 transition-opacity">
                ganti ↻
              </span>
            </button>

            {/* Right: User & Password */}
            <div className="flex-1 flex flex-col">
              <div className="flex items-center border-b-2 border-black dark:border-gray-500 min-h-[58px] sm:min-h-[64px]">
                <div className="w-24 sm:w-28 py-3 px-3 text-center font-serif-pos text-lg sm:text-xl border-r-2 border-black dark:border-gray-500 bg-gray-50/70 dark:bg-gray-800/60 lowercase flex-shrink-0">
                  user
                </div>
                <div className="flex-1 px-4">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="masukkan username"
                    required
                    autoComplete="username"
                    className="w-full font-serif-pos text-lg sm:text-xl outline-none bg-transparent dark:text-white placeholder-gray-400 font-normal"
                  />
                </div>
              </div>

              <div className="flex items-center min-h-[58px] sm:min-h-[64px] relative">
                <div className="w-24 sm:w-28 py-3 px-3 text-center font-serif-pos text-base sm:text-lg border-r-2 border-black dark:border-gray-500 bg-gray-50/70 dark:bg-gray-800/60 lowercase flex-shrink-0">
                  password
                </div>
                <div className="flex-1 px-4 flex items-center pr-3">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="masukkan password"
                    required
                    autoComplete="current-password"
                    className="w-full font-serif-pos text-lg sm:text-xl outline-none bg-transparent dark:text-white placeholder-gray-400 font-normal"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="p-1.5 text-gray-400 hover:text-black dark:hover:text-white transition-colors"
                    title="Lihat / Sembunyikan Password"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>

        <button
          type="submit"
          form="login-form"
          disabled={loading}
          className="w-full mt-4 py-3 bg-black text-white dark:bg-white dark:text-black font-sans font-bold text-sm uppercase tracking-widest hover:opacity-90 active:scale-[0.99] transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <span>{loading ? "Memproses..." : "Masuk ke Kasir"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        {error && (
          <div className="mt-4 p-3 border-2 border-red-500 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-sm text-center font-medium">
            {error}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between text-gray-400 pt-4">
        <div className="text-xs">GESERIN POS — Login Admin &amp; Kasir</div>
        <div className="font-serif-pos text-2xl font-normal text-black dark:text-gray-400 pr-2">
          1
        </div>
      </div>
    </div>
  );
}
