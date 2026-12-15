"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, TrendingUp, DollarSign, ShoppingCart, Award } from "lucide-react";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { DailyReportItem, SummaryReport } from "@/lib/types";

export default function GrafikView() {
  const [summary, setSummary] = useState<SummaryReport | null>(null);
  const [daily, setDaily] = useState<DailyReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hoveredPoint, setHoveredPoint] = useState<{
    date: string;
    income: number;
    cost: number;
    tx: number;
    x: number;
    y: number;
  } | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [sum, day] = await Promise.all([
        api.getSummaryReport(),
        api.getDailyReport(7),
      ]);
      setSummary(sum);
      setDaily(day || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat laporan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  // Kalkulasi data kurva SVG Sesuai Halaman 3 PDF
  const width = 800;
  const height = 360;
  const paddingX = 65;
  const paddingTop = 40;
  const paddingBottom = 55;

  const chartW = width - paddingX * 2;
  const chartH = height - paddingTop - paddingBottom;

  const points = daily.length > 0 ? daily : [];
  const maxVal = Math.max(
    ...points.map((p) => Math.max(p.revenue || p.totalIncome || 0, p.totalCost || 0)),
    100000 // Nilai minimum proporsional
  );

  const getX = (idx: number) =>
    points.length <= 1 ? paddingX + chartW / 2 : paddingX + (idx / (points.length - 1)) * chartW;
  const getY = (val: number) => paddingTop + chartH - (val / maxVal) * chartH;

  const incomeCoords = points.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.revenue || p.totalIncome || 0),
    income: p.revenue || p.totalIncome || 0,
    cost: p.totalCost || 0,
    tx: p.transactions || p.transactionCount || 0,
    date: p.date,
  }));

  const costCoords = points.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.totalCost || 0),
  }));

  const createSmoothPath = (coords: Array<{ x: number; y: number }>) => {
    if (coords.length === 0) return "";
    let d = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i === 0 ? i : i - 1];
      const p1 = coords[i];
      const p2 = coords[i + 1];
      const p3 = coords[i + 2 < coords.length ? i + 2 : i + 1];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    return d;
  };

  const incomePath = createSmoothPath(incomeCoords);
  const costPath = createSmoothPath(costCoords);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-pos text-2xl sm:text-3xl font-bold tracking-tight lowercase">
            laporan &amp; grafik
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            Ringkasan omset total, margin laba bersih, dan kurva performa 7 hari terakhir.
          </p>
        </div>
        <button
          type="button"
          onClick={loadReports}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Muat Ulang</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-gray-400">
          Memuat visualisasi grafik data...
        </div>
      ) : (
        <>
          {/* Kartu Ringkasan Sesuai Halaman 3 PDF */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 border-2 border-black dark:border-gray-700 rounded-2xl bg-white dark:bg-gray-900 shadow-sm flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                  Total Pemasukan
                </p>
                <p className="text-2xl font-black font-mono mt-1 text-black dark:text-white">
                  {formatRupiah(summary?.totalRevenue || summary?.totalIncome || 0)}
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-500 flex justify-between">
                <span>Hari ini:</span>
                <span className="font-mono font-bold text-emerald-600">
                  {formatRupiah(summary?.todayIncome || 0)}
                </span>
              </div>
            </div>

            <div className="p-5 border-2 border-black dark:border-gray-700 rounded-2xl bg-white dark:bg-gray-900 shadow-sm flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                  Keuntungan Bersih (Profit)
                </p>
                <p className="text-2xl font-black font-mono mt-1 text-emerald-600 dark:text-emerald-400">
                  {formatRupiah(summary?.totalProfit || 0)}
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-500 flex justify-between">
                <span>Beban Modal:</span>
                <span className="font-mono font-bold text-gray-600 dark:text-gray-400">
                  {formatRupiah(summary?.totalCost || 0)}
                </span>
              </div>
            </div>

            <div className="p-5 border-2 border-black dark:border-gray-700 rounded-2xl bg-white dark:bg-gray-900 shadow-sm flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                  Total Transaksi
                </p>
                <p className="text-2xl font-black font-mono mt-1 text-black dark:text-white">
                  {summary?.totalTransactions ?? 0}
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-500 flex justify-between">
                <span>Hari ini:</span>
                <span className="font-mono font-bold">
                  {summary?.todayTransactions ?? 0} nota
                </span>
              </div>
            </div>

            <div className="p-5 border-2 border-black dark:border-gray-700 rounded-2xl bg-white dark:bg-gray-900 shadow-sm flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                  Rata-rata Nota Belanja
                </p>
                <p className="text-2xl font-black font-mono mt-1 text-black dark:text-white">
                  {formatRupiah(summary?.averageTransaction || 0)}
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-500 flex justify-between">
                <span>Item Terjual:</span>
                <span className="font-mono font-bold">
                  {summary?.totalItemsSold ?? 0} pcs
                </span>
              </div>
            </div>
          </div>

          {/* Panel Kurva Grafik Garis Ganda Sesuai Halaman 3 PDF */}
          <div className="p-6 border-2 border-black dark:border-gray-700 rounded-2xl bg-white dark:bg-gray-900 shadow-sm space-y-4 relative">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-200 dark:border-gray-800 gap-2">
              <div>
                <h2 className="font-serif-pos text-xl font-bold lowercase tracking-tight">
                  grafik pemasukan &amp; beban
                </h2>
                <p className="text-xs text-gray-500">
                  Kurva perbandingan omset harian (merah) dan beban modal (biru).
                </p>
              </div>

              {/* Legend Sesuai Mockup */}
              <div className="flex items-center gap-4 text-xs font-semibold">
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-1 bg-red-600 rounded-full inline-block" />
                  <span>Pemasukan</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-1 bg-blue-600 rounded-full inline-block" />
                  <span>Beban Modal</span>
                </div>
              </div>
            </div>

            {/* SVG Interactive Chart Canvas */}
            <div className="overflow-x-auto">
              <div className="min-w-[650px] relative">
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  className="w-full h-auto select-none"
                >
                  <defs>
                    <linearGradient id="income-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e61c1c" stopOpacity="0.15" />
                      <stop offset="100%" stopColor="#e61c1c" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Gridlines */}
                  {[0, 1, 2, 3, 4].map((i) => {
                    const y = paddingTop + (chartH / 4) * i;
                    const valLabel = Math.round(maxVal - (maxVal / 4) * i);
                    return (
                      <g key={i}>
                        <line
                          x1={paddingX}
                          y1={y}
                          x2={width - paddingX}
                          y2={y}
                          stroke="#e5e7eb"
                          strokeDasharray="4"
                          className="dark:stroke-gray-800"
                        />
                        <text
                          x={paddingX - 12}
                          y={y + 4}
                          fill="#9ca3af"
                          fontSize="11"
                          textAnchor="end"
                          fontFamily="monospace"
                        >
                          {(valLabel / 1000).toFixed(0)}k
                        </text>
                      </g>
                    );
                  })}

                  {/* X-axis Labels */}
                  {points.map((p, idx) => {
                    const x = getX(idx);
                    const dateShort = p.date.slice(5); // MM-DD
                    return (
                      <g key={p.date}>
                        <line
                          x1={x}
                          y1={height - paddingBottom}
                          x2={x}
                          y2={height - paddingBottom + 5}
                          stroke="#cbd5e1"
                        />
                        <text
                          x={x}
                          y={height - 25}
                          fill="#6b7280"
                          fontSize="11"
                          textAnchor="middle"
                          fontFamily="sans-serif"
                        >
                          {dateShort}
                        </text>
                      </g>
                    );
                  })}

                  {/* Curves */}
                  {costPath && (
                    <path
                      d={costPath}
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {incomePath && (
                    <path
                      d={incomePath}
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Data Points on Income Line */}
                  {incomeCoords.map((pt, idx) => (
                    <g key={idx}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="5"
                        fill="#dc2626"
                        stroke="#ffffff"
                        strokeWidth="2"
                        className="cursor-pointer hover:r-7 transition-all"
                        onMouseEnter={() => setHoveredPoint(pt)}
                        onMouseLeave={() => setHoveredPoint(null)}
                      />
                    </g>
                  ))}
                </svg>

                {/* Hover Tooltip Overlay */}
                {hoveredPoint && (
                  <div
                    className="absolute z-20 pointer-events-none -translate-x-1/2 -translate-y-full mb-3 p-2.5 rounded-xl bg-black text-white text-xs font-mono shadow-xl border border-gray-700"
                    style={{
                      left: `${(hoveredPoint.x / width) * 100}%`,
                      top: `${(hoveredPoint.y / height) * 100}%`,
                    }}
                  >
                    <p className="font-sans font-bold text-gray-300">
                      {hoveredPoint.date}
                    </p>
                    <p className="text-red-400 font-bold">
                      Omset: {formatRupiah(hoveredPoint.income)}
                    </p>
                    <p className="text-blue-400 font-bold">
                      Modal: {formatRupiah(hoveredPoint.cost)}
                    </p>
                    <p className="text-gray-400">
                      Transaksi: {hoveredPoint.tx} nota
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Watermark Angka Halaman "3" Sesuai Mockup PDF */}
            <div className="text-right text-gray-300 dark:text-gray-700 font-serif-pos text-xs select-none pt-2">
              3
            </div>
          </div>
        </>
      )}
    </div>
  );
}
