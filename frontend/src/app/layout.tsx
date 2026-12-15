import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GESERIN POS — Sistem Mesin Kasir",
  description: "Sistem Mesin Kasir & Administrasi Toko GESERIN POS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-screen bg-white text-black dark:bg-gray-950 dark:text-white antialiased transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
