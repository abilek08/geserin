"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { Voucher } from "@/lib/types";

export default function VoucherView() {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">(
    "percentage"
  );
  const [discountValue, setDiscountValue] = useState("");
  const [minPurchase, setMinPurchase] = useState("");
  const [error, setError] = useState("");

  const loadVouchers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getVouchers();
      setVouchers(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat voucher.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVouchers();
  }, [loadVouchers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api.createVoucher({
        code: code.trim().toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        minPurchase: Number(minPurchase || 0),
      });
      setCode("");
      setDiscountValue("");
      setMinPurchase("");
      await loadVouchers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat voucher.");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus voucher ini?")) return;
    try {
      await api.deleteVoucher(id);
      await loadVouchers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus voucher.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Kelola Voucher</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Buat dan kelola kode promo diskon.
          </p>
        </div>
        <button
          type="button"
          onClick={loadVouchers}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Muat Ulang</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="p-4 border border-gray-300 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Kode Voucher</label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            placeholder="HEMAT10"
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-transparent outline-none uppercase"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Tipe</label>
          <select
            value={discountType}
            onChange={(e) =>
              setDiscountType(e.target.value as "percentage" | "fixed")
            }
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 outline-none"
          >
            <option value="percentage">Persentase (%)</option>
            <option value="fixed">Nominal (Rp)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Nilai Diskon</label>
          <input
            type="number"
            min={1}
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            required
            placeholder="10"
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-transparent outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Min. Belanja</label>
          <input
            type="number"
            min={0}
            value={minPurchase}
            onChange={(e) => setMinPurchase(e.target.value)}
            placeholder="0"
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-transparent outline-none"
          />
        </div>
        <button
          type="submit"
          className="py-2 px-4 bg-black text-white dark:bg-white dark:text-black rounded-lg text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90"
        >
          <Plus className="w-4 h-4" />
          <span>Buat</span>
        </button>
      </form>

      <div className="border border-gray-300 dark:border-gray-700 rounded-xl overflow-hidden bg-white dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Diskon</th>
                <th className="px-4 py-3">Min. Belanja</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                    Memuat data...
                  </td>
                </tr>
              ) : vouchers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                    Belum ada voucher.
                  </td>
                </tr>
              ) : (
                vouchers.map((v) => (
                  <tr key={v.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3 font-mono font-bold">{v.code}</td>
                    <td className="px-4 py-3">
                      {v.discountType === "percentage"
                        ? `${v.discountValue}%`
                        : formatRupiah(v.discountValue)}
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {formatRupiah(v.minPurchase)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(v.id)}
                        className="inline-flex items-center p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded"
                        title="Hapus voucher"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
