"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus,
  Minus,
  Trash2,
  PackagePlus,
  RefreshCw,
  Pencil,
  FileSpreadsheet,
  Download,
  Upload,
  X,
  CheckCircle2,
} from "lucide-react";
import * as XLSX from "xlsx";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { Product } from "@/lib/types";

export default function StokView() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Form Tambah Produk
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [stock, setStock] = useState("");
  const [unit, setUnit] = useState("pcs");
  const [categoryId, setCategoryId] = useState<number | undefined>(undefined);

  // Modal Quick Edit (Pencil)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editCostPrice, setEditCostPrice] = useState("");
  const [editStock, setEditStock] = useState("");
  const [editUnit, setEditUnit] = useState("pcs");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getProducts();
      setProducts(data || []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat produk.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await api.createProduct({
        name: name.trim(),
        price: Number(price),
        stock: Number(stock),
        categoryId,
      });
      setName("");
      setPrice("");
      setCostPrice("");
      setStock("");
      setUnit("pcs");
      setFeedback({
        type: "success",
        text: `Produk '${name}' berhasil ditambahkan ke inventaris.`,
      });
      await loadProducts();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menambah produk.",
      });
    }
  };

  const handleAdjustStock = async (id: number, delta: number) => {
    try {
      await api.adjustStock(id, { delta });
      await loadProducts();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mengubah stok.",
      });
    }
  };

  // Buka modal pensil edit
  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setEditName(p.name);
    setEditPrice(String(p.price));
    setEditCostPrice(String(p.costPrice || p.cost_price || 0));
    setEditStock(String(p.stock));
    setEditUnit(p.unit || "pcs");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      await api.updateProduct(editingProduct.id, {
        name: editName.trim(),
        price: Number(editPrice),
        stock: Number(editStock),
      });
      setEditingProduct(null);
      setFeedback({
        type: "success",
        text: `Data produk '${editName}' berhasil diperbarui!`,
      });
      await loadProducts();
    } catch (err) {
      alert(`Gagal menyimpan perubahan: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleDelete = async (id: number, prodName?: string) => {
    if (!confirm(`Hapus produk '${prodName || `#${id}`}' dari inventaris?`)) return;
    try {
      await api.deleteProduct(id);
      if (editingProduct?.id === id) setEditingProduct(null);
      setFeedback({
        type: "success",
        text: "Produk berhasil dihapus.",
      });
      await loadProducts();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menghapus produk.",
      });
    }
  };

  // Fitur Download Template Excel
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        "Nama Produk": "Mie Pedas Level 1",
        "Kategori": "Makanan",
        "Harga Jual": 12000,
        "Harga Modal": 8000,
        "Stok": 100,
        "Satuan": "porsi",
      },
      {
        "Nama Produk": "Es Teh Manis",
        "Kategori": "Minuman",
        "Harga Jual": 5000,
        "Harga Modal": 2500,
        "Stok": 150,
        "Satuan": "gelas",
      },
      {
        "Nama Produk": "Dimsum Siomay",
        "Kategori": "Snack",
        "Harga Jual": 10000,
        "Harga Modal": 6000,
        "Stok": 80,
        "Satuan": "porsi",
      },
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Daftar_Produk");
    XLSX.writeFile(wb, "Template_Import_Produk_GESERIN.xlsx");
  };

  // Fitur Export Data Stok ke Excel (.xlsx)
  const handleExportExcel = () => {
    if (products.length === 0) {
      alert("Belum ada data produk untuk diekspor!");
      return;
    }

    const exportRows = products.map((p) => {
      const modal = p.costPrice || p.cost_price || 0;
      const profit = p.price - modal;
      const marginPct = p.price > 0 ? Math.round((profit / p.price) * 100) : 0;
      return {
        "ID": p.id,
        "Nama Produk": p.name,
        "Kategori": p.categoryName || "Umum",
        "Satuan": p.unit || "pcs",
        "Harga Modal": modal,
        "Harga Jual": p.price,
        "Untung (Rp)": profit,
        "Margin (%)": `${marginPct}%`,
        "Sisa Stok": p.stock,
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inventaris_Stok");
    XLSX.writeFile(wb, `Data_Stok_GESERIN_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Fitur Import Excel (.xlsx / .csv)
  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: "array" });
      const firstSheet = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheet];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: "" });

      if (!rawRows || rawRows.length === 0) {
        alert("File Excel kosong atau tidak memiliki baris data!");
        return;
      }

      let countSuccess = 0;
      for (const row of rawRows) {
        const normalized: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(row)) {
          normalized[k.trim().toLowerCase()] = v;
        }

        const pName = String(
          normalized["nama produk"] ||
          normalized["nama barang"] ||
          normalized["nama"] ||
          normalized["name"] ||
          ""
        ).trim();

        if (!pName) continue;

        const pPrice = Number(normalized["harga jual"] || normalized["harga"] || normalized["price"] || 0);
        const pStock = Number(normalized["stok"] || normalized["stock"] || normalized["qty"] || 0);

        const existing = products.find((p) => p.name.toLowerCase() === pName.toLowerCase());
        if (existing) {
          await api.updateProduct(existing.id, { price: pPrice, stock: pStock });
        } else {
          await api.createProduct({ name: pName, price: pPrice, stock: pStock });
        }
        countSuccess++;
      }

      setFeedback({
        type: "success",
        text: `Berhasil mengimpor ${countSuccess} data produk dari file Excel!`,
      });
      await loadProducts();
    } catch (err) {
      alert(`Gagal mengimpor file Excel: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Kalkulasi live margin pada modal edit
  const curEditPrice = Number(editPrice || 0);
  const curEditCost = Number(editCostPrice || 0);
  const curEditProfit = curEditPrice - curEditCost;
  const curEditMarginPct = curEditPrice > 0 ? Math.round((curEditProfit / curEditPrice) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Header & Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-pos text-2xl sm:text-3xl font-bold tracking-tight lowercase">
            data stok &amp; inventaris
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            Kelola master harga jual, modal, penyesuaian stok instan, dan impor data spreadsheet.
          </p>
        </div>

        {/* Toolbar Excel & Refresh */}
        <div className="flex items-center flex-wrap gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportFile}
            accept=".xlsx, .xls, .csv"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer transition-colors shadow-xs"
            title="Import produk dari file Excel (.xlsx)"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Excel</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
            title="Download Template Format Excel"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Template</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
            title="Export inventaris ke file Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={loadProducts}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Muat Ulang</span>
          </button>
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

      {/* Form Tambah Produk Baru */}
      <form
        onSubmit={handleCreate}
        className="p-4 sm:p-5 border-2 border-black dark:border-gray-700 rounded-2xl bg-white dark:bg-gray-900 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end shadow-sm"
      >
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
            Nama Produk
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Contoh: Mie Gacoan Manis Pedas"
            className="w-full px-3 py-2 text-xs bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg outline-none focus:border-black font-medium"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
            Harga Jual (Rp)
          </label>
          <input
            type="number"
            min={0}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
            placeholder="12000"
            className="w-full px-3 py-2 text-xs bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg font-mono font-bold outline-none focus:border-black"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-gray-500 uppercase mb-1">
            Stok Awal
          </label>
          <input
            type="number"
            min={0}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            required
            placeholder="100"
            className="w-full px-3 py-2 text-xs bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg font-mono font-bold outline-none focus:border-black"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 px-4 bg-black text-white dark:bg-white dark:text-black font-bold text-xs uppercase tracking-wider rounded-lg hover:opacity-90 flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
        >
          <PackagePlus className="w-4 h-4" />
          <span>Tambah</span>
        </button>
      </form>

      {/* Tabel Inventaris & Margin Laba */}
      <div className="border border-gray-300 dark:border-gray-700 rounded-2xl overflow-hidden bg-white dark:bg-gray-900 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-gray-50 dark:bg-gray-800/80 border-b border-gray-300 dark:border-gray-700 text-[11px] uppercase tracking-wider font-semibold text-gray-600 dark:text-gray-300">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Produk &amp; Satuan</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 font-mono">Modal (HPP)</th>
                <th className="px-4 py-3 font-mono">Harga Jual</th>
                <th className="px-4 py-3 font-mono">Untung / Margin</th>
                <th className="px-4 py-3 text-center">Stok</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800 font-sans">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                    Memuat inventaris produk...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                    Belum ada produk di dalam inventaris.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const modal = p.costPrice || p.cost_price || 0;
                  const profit = p.price - modal;
                  const marginPct = p.price > 0 ? Math.round((profit / p.price) * 100) : 0;
                  const isLow = p.stock <= 5;

                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-bold text-gray-400">
                        #{p.id}
                      </td>
                      <td className="px-4 py-3 font-bold text-sm capitalize">
                        {p.name}
                        <span className="block text-[11px] font-normal text-gray-500 font-mono">
                          Satuan: {p.unit || "pcs"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[10px] font-bold uppercase">
                          {p.categoryName || "Umum"}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-gray-500">
                        {formatRupiah(modal)}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-black dark:text-white">
                        {formatRupiah(p.price)}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold">
                        <span className={profit >= 0 ? "text-emerald-600" : "text-red-500"}>
                          +{formatRupiah(profit)}
                        </span>
                        <span className="block text-[10px] text-gray-400 font-normal">
                          {marginPct}% margin
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(p.id, -1)}
                            className="p-1 rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
                            title="Kurang 1 stok"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span
                            className={`w-10 text-center font-mono font-extrabold ${
                              isLow ? "text-red-600 font-black" : ""
                            }`}
                          >
                            {p.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(p.id, 1)}
                            className="p-1 rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800"
                            title="Tambah 1 stok"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="inline-flex items-center p-1.5 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          title="Edit produk lengkap (Pensil)"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id, p.name)}
                          className="inline-flex items-center p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                          title="Hapus produk"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Quick Edit (Pencil Pop-up dengan Live Margin Calculator) */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingProduct(null);
          }}
        >
          <div className="bg-white dark:bg-gray-900 border-2 border-black dark:border-gray-700 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-black dark:text-white">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-800 pb-3">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
                  Produk #{editingProduct.id}
                </span>
                <h3 className="font-bold text-lg mt-1">
                  Edit Detail Produk
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1 rounded text-gray-400 hover:text-black dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-500 uppercase mb-1">
                  Nama Produk
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg text-sm font-bold outline-none focus:border-black"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-500 uppercase mb-1">
                    Harga Jual (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg font-mono font-bold text-sm outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-500 uppercase mb-1">
                    Harga Modal (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editCostPrice}
                    onChange={(e) => setEditCostPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg font-mono text-sm outline-none focus:border-black text-gray-500"
                  />
                </div>
              </div>

              {/* Live Margin Calculation Preview */}
              <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 flex justify-between items-center font-mono">
                <span className="font-sans text-gray-500">Estimasi Margin:</span>
                <span
                  className={`font-bold ${
                    curEditProfit >= 0 ? "text-emerald-600" : "text-red-500"
                  }`}
                >
                  +{formatRupiah(curEditProfit)} ({curEditMarginPct}%)
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-500 uppercase mb-1">
                    Jumlah Stok
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editStock}
                    onChange={(e) => setEditStock(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg font-mono font-bold text-sm outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-500 uppercase mb-1">
                    Satuan
                  </label>
                  <input
                    type="text"
                    value={editUnit}
                    onChange={(e) => setEditUnit(e.target.value)}
                    placeholder="pcs / porsi"
                    className="w-full px-3 py-2 bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg text-sm outline-none focus:border-black"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t border-gray-200 dark:border-gray-800">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold text-xs uppercase tracking-wider rounded-xl hover:opacity-90 flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan Perubahan</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(editingProduct.id, editingProduct.name)}
                  className="px-3 py-2.5 border border-red-500 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 font-bold text-xs rounded-xl"
                  title="Hapus Produk"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
