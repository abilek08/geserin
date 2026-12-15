"use client";

import { useState } from "react";

interface PengaturanViewProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export default function PengaturanView({
  darkMode,
  onToggleDarkMode,
}: PengaturanViewProps) {
  const [language, setLanguage] = useState<"id" | "eng">("id");

  return (
    <div className="p-6 md:p-12 max-w-4xl mx-auto select-none space-y-12">
      {/* Judul Header Sesuai Halaman 9 PDF */}
      <div className="text-center">
        <h2 className="font-sans text-4xl md:text-5xl font-extrabold lowercase text-black dark:text-white">
          pengaturan
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
        {/* Kolom Kiri: Pengaturan Tema & Bahasa Sesuai Halaman 9 */}
        <div className="space-y-6">
          {/* Kartu Theme Toggle Sesuai Halaman 9 */}
          <div className="border border-gray-300 dark:border-gray-700 rounded-full px-6 py-3.5 flex items-center justify-between bg-white dark:bg-gray-900 shadow-xs">
            <span className="font-sans text-xl font-bold lowercase">theme</span>
            <div className="flex items-center gap-3">
              <span className="font-sans text-sm font-semibold lowercase">black</span>
              <button
                type="button"
                onClick={onToggleDarkMode}
                className={`relative w-14 h-7 rounded-full transition-colors cursor-pointer border ${
                  darkMode ? "bg-gray-800 border-gray-600" : "bg-black border-black"
                }`}
              >
                <div
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-[#8ce067] shadow-sm transition-transform duration-200 ${
                    darkMode ? "translate-x-7" : "translate-x-1"
                  }`}
                />
              </button>
              <span className="font-sans text-sm font-semibold lowercase">white</span>
            </div>
          </div>

          {/* Kartu Language Toggle Sesuai Halaman 9 */}
          <div className="border border-gray-300 dark:border-gray-700 rounded-full px-6 py-3.5 flex items-center justify-between bg-white dark:bg-gray-900 shadow-xs">
            <span className="font-sans text-xl font-bold lowercase">language</span>
            <div className="flex items-center gap-3">
              <span className="font-sans text-sm font-semibold lowercase">id</span>
              <button
                type="button"
                onClick={() => setLanguage((prev) => (prev === "id" ? "eng" : "id"))}
                className="relative w-14 h-7 rounded-full transition-colors cursor-pointer border-2 border-black dark:border-white bg-transparent"
              >
                <div
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-[#8ce067] shadow-sm transition-transform duration-200 ${
                    language === "eng" ? "translate-x-7" : "translate-x-1"
                  }`}
                />
              </button>
              <span className="font-sans text-sm font-semibold lowercase">eng</span>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Support, Dev, Desgin Sesuai Halaman 9 PDF */}
        <div className="space-y-6 pl-0 md:pl-8 text-black dark:text-white">
          {/* Support Section */}
          <div>
            <div className="inline-block border border-gray-400 dark:border-gray-600 px-4 py-0.5 text-xs font-sans mb-3 lowercase font-medium">
              support
            </div>
            <div className="space-y-1 font-sans font-bold text-base md:text-lg">
              <div>cukimami@gmail.com</div>
              <div>01293120901</div>
              <div>www.anjai.com</div>
            </div>
          </div>

          {/* Dev Section */}
          <div>
            <div className="inline-block border border-gray-400 dark:border-gray-600 px-4 py-0.5 text-xs font-sans mb-2 lowercase font-medium">
              dev
            </div>
            <div className="font-sans font-bold text-lg md:text-xl">
              abil
            </div>
          </div>

          {/* Desgin Section (Typo persis Halaman 9 PDF) */}
          <div>
            <div className="inline-block border border-gray-400 dark:border-gray-600 px-4 py-0.5 text-xs font-sans mb-1 lowercase font-medium">
              desgin
            </div>
          </div>
        </div>
      </div>

      {/* Watermark Angka Halaman "9" Sesuai Mockup PDF */}
      <div className="text-right text-gray-400 font-serif-pos text-xl mt-12 select-none">
        9
      </div>
    </div>
  );
}
