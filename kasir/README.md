# Sistem Kasir POS (Python & SQLite)

Aplikasi kasir (Point of Sale) versi Python berbasis Flask dan SQLite native. Memiliki fitur lengkap untuk manajemen produk (CRUD), kategori, transaksi kasir, pengurangan stok otomatis, dan cetak struk pembayaran.

## Cara Menjalankan

1. Masuk ke folder kasir:
   ```bash
   cd /mnt/ssd/Projects/b/kasir
   ```

2. Jalankan aplikasi (Flask sudah terpasang di sistem):
   ```bash
   python3 app.py
   ```
   *Atau jika menggunakan environment terpisah:*
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   python app.py
   ```

3. Buka di browser:
   - **Tampilan Kasir & CRUD:** `http://localhost:5000`
   - **API Base URL:** `http://localhost:5000/api/v1`

## Fitur & Endpoint API

### 1. Produk (CRUD Lengkap)
- `GET /api/v1/products`: Mengambil seluruh daftar produk dan nama kategori.
- `GET /api/v1/products/<id>`: Mengambil detail produk berdasarkan ID.
- `POST /api/v1/products`: Menambahkan produk baru (`name`, `price`, `stock`, `categoryId`).
- `PUT /api/v1/products/<id>`: Mengubah data produk (nama, harga, stok, kategori).
- `DELETE /api/v1/products/<id>`: Menghapus produk.

### 2. Kategori
- `GET /api/v1/categories`: Mengambil daftar kategori.
- `POST /api/v1/categories`: Menambahkan kategori baru (`name`).
- `DELETE /api/v1/categories/<id>`: Menghapus kategori.

### 3. Transaksi & Kasir
- `POST /api/v1/transactions`: Memproses checkout kasir secara atomic:
  - Menggabungkan kuantitas item yang duplikat dalam satu request.
  - Memvalidasi stok mencukupi dan mengunci pengurangan stok (`PRAGMA journal_mode = WAL` & `BEGIN IMMEDIATE`).
  - Memvalidasi uang yang dibayarkan (`paidAmount >= total`).
  - Menghitung kembalian dan membuat nomor struk acak unik (`TRX-YYYYMMDD-XXXX`).
  - Menyimpan rincian item transaksi.
- `GET /api/v1/transactions`: Mengambil riwayat seluruh transaksi belanja.
- `GET /api/v1/transactions/<id>`: Mengambil detail struk transaksi beserta rincian item belanja.

### 4. Tampilan Web Browser (Localhost)
- **Tab Kasir**: Memilih produk untuk dimasukkan ke keranjang belanja, mengubah kuantitas item, memasukkan uang bayar, menghitung kembalian langsung, dan cetak struk pembayaran modal.
- **Tab Manajemen Produk**: Formulir tambah produk baru, modal edit produk, hapus produk, serta form tambah kategori.
- **Tab Riwayat Transaksi**: Tabel riwayat penjualan dengan fitur lihat rincian struk belanja.
