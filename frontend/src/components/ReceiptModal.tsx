"use client";

import { useEffect } from "react";
import { Printer, X } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { Transaction } from "@/lib/types";

interface ReceiptModalProps {
  receipt: Transaction | null;
  onClose: () => void;
}

export default function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!receipt) return null;

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      // Jika berjalan di Electron desktop app, manfaatkan silent print jika ada
      const desktopAPI = (window as unknown as { desktopAPI?: { printReceipt: (opt?: unknown) => Promise<boolean> } }).desktopAPI;
      if (desktopAPI?.printReceipt) {
        desktopAPI.printReceipt();
      } else {
        window.print();
      }
    }
  };

  const now = new Date(receipt.createdAt || Date.now());
  const dateStr = now.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
  const timeStr = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const totalQty = receipt.items
    ? receipt.items.reduce((sum, item) => sum + item.quantity, 0)
    : 1;

  const discountAmount = receipt.discountAmount || 0;
  const discountPercent =
    receipt.subtotal > 0 && discountAmount > 0
      ? Math.round((discountAmount / receipt.subtotal) * 100)
      : 0;

  return (
    <div
      id="receipt-modal-container"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="receipt-paper p-6 sm:p-8 font-sans text-black relative my-auto rounded-lg">
        {/* Label "struk" Di Sisi Atas/Kiri Sesuai Halaman 5 */}
        <div className="flex items-center justify-between border-b border-gray-300 pb-3 mb-4">
          <h3 className="font-serif-pos text-3xl font-extrabold lowercase">
            struk
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="no-print text-gray-400 hover:text-black p-1 rounded transition-colors"
            title="Tutup (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Header Toko Sesuai Halaman 5 */}
        <div className="text-center mb-4">
          <div className="font-bold text-lg">nama toko</div>
          <div className="text-xs text-gray-600">alamat toko</div>
          <div className="text-xs text-gray-600">no telp +620****8910</div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-300 my-3" />

        {/* Metadata Transaksi Sesuai Halaman 5 */}
        <div className="text-xs flex justify-between mb-2">
          <div>
            <div>{dateStr}</div>
            <div>{timeStr}</div>
          </div>
          <div className="text-right">
            <div>{receipt.cashierName || "caitly(kasir)"}</div>
            <div>
              {receipt.customerName || "Pelanggan"}{" "}
              {receipt.tableNumber && receipt.tableNumber !== "-"
                ? `(Meja ${receipt.tableNumber})`
                : "(pelanggan)"}
            </div>
          </div>
        </div>
        <div className="text-xs font-semibold mb-3">
          {receipt.code || (receipt.id ? `#${receipt.id}` : "No 0-1 (antrean/urutan)")}
        </div>

        {/* Divider */}
        <div className="border-t border-gray-300 my-3" />

        {/* Itemized List Sesuai Halaman 5 */}
        <div className="space-y-2.5 text-xs mb-3">
          {receipt.items && receipt.items.length > 0 ? (
            receipt.items.map((item, idx) => (
              <div key={item.id || idx} className="flex justify-between items-start">
                <div className="flex-1 pr-2">
                  <div className="font-bold text-sm">
                    {idx + 1}. {item.productName}
                  </div>
                  <div className="text-[11px] text-gray-600">
                    {item.quantity}x {formatRupiah(item.unitPrice)}
                  </div>
                </div>
                <div className="font-bold text-sm whitespace-nowrap">
                  {formatRupiah(item.subtotal)}
                </div>
              </div>
            ))
          ) : (
            <div className="flex justify-between items-start">
              <div className="flex-1 pr-2">
                <div className="font-bold text-sm">Pesanan Kasir</div>
                <div className="text-[11px] text-gray-600">
                  1x {formatRupiah(receipt.totalAmount)}
                </div>
              </div>
              <div className="font-bold text-sm whitespace-nowrap">
                {formatRupiah(receipt.totalAmount)}
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="border-t border-gray-300 my-3" />

        {/* Ringkasan Total & Pembayaran Sesuai Halaman 5 */}
        <div className="space-y-1.5 text-xs font-mono">
          <div className="flex justify-between font-bold font-sans">
            <span>QTY : {totalQty}</span>
            <span />
          </div>
          <div className="flex justify-between">
            <span className="font-sans lowercase">sub total</span>
            <span className="font-bold">
              {formatRupiah(receipt.subtotal || receipt.totalAmount)}
            </span>
          </div>

          {discountAmount > 0 && (
            <div className="flex justify-between text-gray-700">
              <span className="font-sans">
                diskon: {discountPercent > 0 ? `${discountPercent} %` : ""}
              </span>
              <span>-{formatRupiah(discountAmount)}</span>
            </div>
          )}

          <div className="flex justify-between font-bold text-sm pt-1 border-t border-gray-200">
            <span className="font-sans lowercase">total</span>
            <span>{formatRupiah(receipt.totalAmount)}</span>
          </div>
          <div className="flex justify-between font-bold pt-1">
            <span className="font-sans lowercase">
              bayar ({receipt.paymentMethod?.toLowerCase() || "cash"})
            </span>
            <span>{formatRupiah(receipt.paidAmount || receipt.totalAmount)}</span>
          </div>
          <div className="flex justify-between font-bold">
            <span className="font-sans lowercase">kembali</span>
            <span>{formatRupiah(receipt.changeAmount || 0)}</span>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-300 my-4" />

        {/* Pesan Penutup Sesuai Halaman 5 */}
        <div className="text-[11px] text-center leading-relaxed text-gray-700 font-normal">
          <div>barang yang sudah dibayar tidak bisa di</div>
          <div>kembalikan,terimakasihh terimakasihh</div>
          <div>sudah berbelanja</div>
        </div>

        {/* Tombol Aksi (no-print) */}
        <div className="no-print mt-6 pt-4 border-t border-gray-200 flex gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 py-2.5 bg-black text-white font-bold text-xs uppercase tracking-wider hover:opacity-90 rounded flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Struk</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 border border-black font-bold text-xs uppercase tracking-wider hover:bg-gray-100 rounded cursor-pointer"
          >
            Tutup
          </button>
        </div>

        {/* Watermark Angka Halaman "5" Sesuai PDF */}
        <div className="no-print text-right text-gray-400 font-serif-pos text-xs mt-3 select-none">
          5
        </div>
      </div>
    </div>
  );
}
