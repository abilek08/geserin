"use client";

import { X, QrCode, CheckCircle2 } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface QRISModalProps {
  isOpen: boolean;
  amount: number;
  customerName?: string;
  onSuccess: () => void;
  onClose: () => void;
}

export default function QRISModal({
  isOpen,
  amount,
  customerName,
  onSuccess,
  onClose,
}: QRISModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-gray-900 border-2 border-black dark:border-gray-700 rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl text-black dark:text-white">
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-800 pb-3">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5" />
            <h3 className="font-bold text-base">Pembayaran QRIS</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-gray-400 hover:text-black dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-gray-500 font-medium">
            GESERIN STORE INDONESIA
          </p>
          <p className="text-2xl font-bold font-mono text-black dark:text-white">
            {formatRupiah(amount)}
          </p>
          {customerName && (
            <p className="text-xs text-gray-500">
              Pelanggan: <span className="font-semibold">{customerName}</span>
            </p>
          )}
        </div>

        {/* QR Code Graphic Mockup */}
        <div className="p-4 bg-white border border-gray-300 rounded-xl inline-block mx-auto shadow-inner">
          <svg
            className="w-48 h-48 mx-auto"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Outer border & alignment squares */}
            <rect width="100" height="100" fill="white" />
            <rect x="5" y="5" width="30" height="30" fill="black" />
            <rect x="9" y="9" width="22" height="22" fill="white" />
            <rect x="13" y="13" width="14" height="14" fill="black" />

            <rect x="65" y="5" width="30" height="30" fill="black" />
            <rect x="69" y="9" width="22" height="22" fill="white" />
            <rect x="73" y="13" width="14" height="14" fill="black" />

            <rect x="5" y="65" width="30" height="30" fill="black" />
            <rect x="9" y="69" width="22" height="22" fill="white" />
            <rect x="13" y="73" width="14" height="14" fill="black" />

            {/* Pattern Dots */}
            <rect x="42" y="10" width="6" height="6" fill="black" />
            <rect x="52" y="15" width="6" height="6" fill="black" />
            <rect x="42" y="25" width="6" height="6" fill="black" />
            <rect x="52" y="30" width="6" height="6" fill="black" />

            <rect x="10" y="42" width="6" height="6" fill="black" />
            <rect x="25" y="50" width="6" height="6" fill="black" />
            <rect x="42" y="42" width="16" height="16" fill="black" />
            <rect x="46" y="46" width="8" height="8" fill="white" />

            <rect x="65" y="45" width="6" height="6" fill="black" />
            <rect x="75" y="40" width="6" height="6" fill="black" />
            <rect x="85" y="52" width="6" height="6" fill="black" />

            <rect x="45" y="68" width="6" height="6" fill="black" />
            <rect x="55" y="78" width="6" height="6" fill="black" />
            <rect x="68" y="68" width="6" height="6" fill="black" />
            <rect x="78" y="75" width="6" height="6" fill="black" />
            <rect x="88" y="85" width="6" height="6" fill="black" />
          </svg>
          <p className="text-[10px] text-gray-500 font-mono mt-1">
            NMID: ID1020088291024
          </p>
        </div>

        <p className="text-xs text-gray-500">
          Arahkan aplikasi e-wallet (BCA, GoPay, OVO, Dana) pelanggan ke kode QR di atas.
        </p>

        <div className="pt-2 flex flex-col gap-2">
          <button
            type="button"
            onClick={onSuccess}
            className="w-full py-2.5 bg-black text-white dark:bg-white dark:text-black font-bold text-xs uppercase tracking-wider rounded-xl hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Konfirmasi Pembayaran Diterima</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 text-xs font-semibold text-gray-500 hover:text-black dark:hover:text-white"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
