# Panduan Penggunaan GESERIN POS Ecosystem

Dokumentasi operasional, panduan penggunaan fitur, dan referensi endpoint domain sistem GESERIN POS.

---

## 1. TL;DR & Pemetaan Endpoint / Subdomain

Sistem GESERIN terbagi menjadi 4 endpoint terisolasi dengan routing otomatis melalui Cloudflare Tunnel & Next.js Middleware:

| Domain / Subdomain | Target Pengguna | Autentikasi | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| **`order.abilex.my.id`** | Pelanggan / Pembeli | Tanpa Login (Publik) | Buku menu digital, pemesanan nomor meja, keranjang belanja, live tracking status pesanan |
| **`kasir.abilex.my.id`** | Staf Meja Kasir | Kasir (`caitly`) | Mesin kasir POS, keranjang, input tunai, kembalian, antrean order meja, konfirmasi pembayaran |
| **`admin.abilex.my.id`** | Owner / Manager | Admin (`admin`) | Dashboard omset & profit, inventaris stok produk, kode voucher promo, kelola akun staf kasir |
| **`api.abilex.my.id`** | Backend Services | Bearer Token / API | Layanan REST API Express terpusat (`/api/v1/...`) |

### Akses Alternatif (Lokal & Jaringan Toko)
- **Gateway Hub**: `http://localhost:3000/` (Menu pemilihan portal untuk akses lokal)
- **Direct Kasir**: `http://localhost:3000/kasir`
- **Direct Admin**: `http://localhost:3000/admin`
- **Direct Self-Order**: `http://localhost:3000/order` (atau `http://localhost:3000/pesan`)
- **Backend Native**: `http://localhost:1234/`
- **Slide Presentasi Alpro**: `http://localhost:1234/presentasi`

---

## 2. Akun & Kredensial Login

| Peran (Role) | Username | Password | Akses Portal |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `admin123` | Portal Admin (`admin.abilex.my.id`) & Portal Kasir |
| **Kasir** | `caitly` | `kasir123` | Hanya Portal Kasir (`kasir.abilex.my.id`) |

> **Catatan Keamanan Multi-Portal:**  
> Jika akun kasir mencoba login pada `admin.abilex.my.id`, sistem secara otomatis menolak akses dan menampilkan tombol pengalihan langsung ke portal kasir.

---

## 3. Panduan Fitur per Portal

### A. Portal Pemesanan Pelanggan (`order.abilex.my.id`)

Ditujukan untuk pelanggan di meja makan atau via scan QR Code meja:

1. **Eksplorasi Menu**:
   - Buka `https://order.abilex.my.id`.
   - Pilih menu makanan, minuman, atau snack yang diinginkan.
   - Perhatikan indikator sisa stok dan harga per porsi.
2. **Kelola Keranjang Belanja**:
   - Klik tombol **+ Tambah** pada menu pilihan.
   - Atur kuantiti pesanan menggunakan tombol `+` atau `-`.
3. **Kirim Pesanan ke Kasir**:
   - Buka panel keranjang di sisi kanan / bawah layar.
   - Masukkan **Nama Pelanggan** dan **Nomor Meja** (misal: Meja `05`).
   - Masukkan kode voucher jika ada (misal: `kimpul_suka`).
   - Klik **Kirim Pesanan ke Kasir**.
4. **Pantau Status Pesanan (Live Tracking)**:
   - Setelah order dikirim, layar menampilkan struk digital dan status pesanan:
     * `PENDING` (Kuning): Pesanan diterima mesin, silakan lakukan pembayaran tunai di kasir.
     * `PROCESSING` (Biru): Pembayaran telah lunas dikonfirmasi kasir, pesanan sedang disiapkan di dapur.
     * `READY` (Hijau): Makanan/minuman telah siap saji, silakan ambil di counter atau tunggu diantar.
     * `PAID` (Hitam/Abu-abu): Transaksi tuntas.

---

### B. Portal Kasir POS (`kasir.abilex.my.id`)

Fokus operasional kasir harian yang cepat, responsif, dan bebas gangguan menu administratif:

1. **Login & Pilih Shift**:
   - Buka `https://kasir.abilex.my.id`.
   - Klik kotak **Shift** di sebelah kiri untuk mengganti shift kerja (`Shift 1`, `Shift 2`, atau `Shift 3`).
   - Masukkan username `caitly` dan password `kasir123`, lalu klik **Masuk ke Kasir**.
2. **Transaksi Kasir Langsung (Direct Checkout)**:
   - Klik produk pada katalog untuk dimasukkan ke nota belanja.
   - Masukkan nama pembeli (opsional).
   - Masukkan kode promo voucher jika pelanggan memiliki kupon diskon (contoh: `kimpul_suka` untuk diskon 10%) lalu klik **Terapkan**.
   - Masukkan nominal uang tunai yang diterima pada kolom **Nominal Tunai Dibayar**.
   - Periksa kalkulasi otomatis **Subtotal**, **Diskon**, **Total Tagihan**, dan **Kembalian**.
   - Klik **Bayar & Selesaikan Transaksi**. Transaksi otomatis tercatat dan stok produk terpotong.
3. **Memproses Pesanan Meja & Alur Dapur (Sub-Tab Kasir)**:
   Kasir memiliki 2 sub-tab navigasi di bagian atas:
   - **Sub-Tab 1: Terminal Kasir Langsung**:
     * Katalog produk & nota belanja kasir langsung.
     * Jika ada pesanan mandiri aktif dari meja pelanggan, banner kuning di atas katalog menampilkan pesanan aktif tersebut lengkap dengan tombol aksi cepat (`Bayar Kasir`, `Makanan Siap Saji`, atau `Pesanan Selesai`).
     * Tersedia tautan cepat **Kelola Antrean Lengkap ➔** untuk berpindah ke antrean penuh.
   - **Sub-Tab 2: Antrean Pesanan Pembeli & Dapur**:
     * Menampilkan seluruh pesanan aktif lengkap dengan filter status: `Semua`, `Menunggu Bayar` (Pending), `Sedang Dimasak` (Processing), dan `Makanan Siap Saji` (Ready).
     * Tombol aksi berubah otomatis mengikuti alur masak:
       1. **Menunggu Bayar (`PENDING`)**: Klik **Terima Pembayaran Cash / QRIS** -> Masukkan nominal uang, cetak struk -> Status otomatis berubah ke **Sedang Dimasak** (`PROCESSING`).
       2. **Sedang Dimasak (`PROCESSING`)**: Setelah koki/dapur selesai memasak hidangan, klik **Tandai Makanan Telah Siap / Matang** -> Status otomatis berubah ke **Makanan Siap** (`READY`), dan suara lonceng *chime* berbunyi di layar pelanggan.
       3. **Makanan Siap (`READY`)**: Saat pesanan diserahkan ke pelanggan, klik **Pesanan Selesai / Diserahkan** -> Status berubah menjadi lunas tuntas (`PAID`) dan masuk ke riwayat.
4. **Riwayat Transaksi Kasir**:
   - Buka tab **Riwayat Transaksi** pada navigasi sidebar untuk memeriksa nota transaksi yang diproses shift aktif.

---

### C. Portal Administrasi & Kontrol Toko (`admin.abilex.my.id`)

Portal khusus pemilik / manajemen toko untuk kontrol finansial dan data master:

1. **Login Administrator**:
   - Buka `https://admin.abilex.my.id`.
   - Masukkan username `admin` dan password `admin123`.
2. **Data Stok & Inventaris (`/stok`)**:
   - **Tambah Produk**: Isi Nama Produk, Kategori, Harga Jual, Harga Modal (Cost Price), Satuan (pcs/lusin/porsi), dan Stok Awal pada formulir atas, lalu klik **Tambah Produk**.
   - **Penyesuaian Stok Instan**: Pada tabel produk, klik tombol `+` atau `-` untuk menambah atau mengurangi stok harian secara instan.
   - **Hapus Produk**: Klik ikon sampah merah untuk menghapus item yang sudah diskontinu.
3. **Laporan Keuangan & Grafik Penjualan (`/grafik`)**:
   - **Ringkasan Kartu Metrik**:
     * *Total Pendapatan*: Akumulasi seluruh uang masuk.
     * *Total Transaksi*: Jumlah nota belanja yang berhasil diproses.
     * *Total Keuntungan Bersih (Profit)*: Pendapatan dikurangi total modal (`cost_price * qty`).
     * *Rata-rata Nota*: Rata-rata belanja per pelanggan.
   - **Grafik 7 Hari Terakhir**: Visualisasi grafik tren omset harian.
4. **Kelola Voucher Diskon (`/voucher`)**:
   - **Buat Voucher**:
     * Masukkan kode promo unik (contoh: `WEEKEND50`, `DISKON10`).
     * Pilih tipe diskon: `Persentase (%)` atau `Nominal Tetap (Rp)`.
     * Masukkan nilai diskon dan batas minimal belanja.
     * Tentukan kuota stok voucher.
     * Klik **Buat Voucher**.
   - **Hapus Voucher**: Klik ikon sampah untuk menonaktifkan kode voucher.
5. **Kelola Pengguna & Kasir (`/users`)**:
   - **Tambah Kasir Baru**: Isi Nama Lengkap, Username, Password, dan pilih Role (`Kasir` atau `Administrator`).
   - **Hapus Akun**: Hapus akses staf yang sudah tidak bekerja.
6. **Audit Seluruh Transaksi (`/riwayat`)**:
   - Audit komprehensif seluruh transaksi yang masuk dari seluruh kasir dan pesanan online.

---

## 4. Perintah Operasional & Manajemen Server (PM2)

Semua service berjalan otomatis di background via PM2:

```bash
# 1. Cek status semua service (backend, frontend, cloudflared)
pm2 status

# 2. Pantau log real-time
pm2 logs pos-backend
pm2 logs pos-frontend
pm2 logs cuukimai-tunnel

# 3. Restart service jika ada pembaruan kode
pm2 restart pos-backend
pm2 restart pos-frontend

# 4. Simpan status proses agar otomatis aktif setelah reboot
pm2 save
```

---

## 5. Pengujian Kualitas & Tipe Data

```bash
# Typecheck backend
npm run typecheck

# Typecheck frontend
cd frontend && npm run typecheck

# Rebuild frontend Next.js production
cd frontend && npm run build
```

---

## 6. Aplikasi Desktop Mesin Kasir (Linux & Windows)

Khusus bagian kasir, kini tersedia aplikasi desktop native (`desktop/`) untuk pengalaman mesin kasir POS yang lebih cepat, mendukung mode fullscreen kiosk, dan terintegrasi langsung dengan printer struk thermal.

### Lokasi File Paket Siap Pakai
- **Windows (Portable 64-bit)**:
  `/mnt/ssd/Projects/b/desktop/dist/GESERIN-POS-Kasir-Windows-x64.zip`
- **Linux (Standalone 64-bit)**:
  `/mnt/ssd/Projects/b/desktop/dist/GESERIN-POS-Kasir-Linux-x64.tar.gz`

### Cara Menjalankan di Linux (Arch / Hyprland / GNOME / KDE)
1. **Lewat Menu Aplikasi (App Launcher)**:
   Buka launcher (Hyprlauncher / Rofi / dmenu), ketik **GESERIN POS Kasir**, lalu Enter.
2. **Lewat Terminal**:
   ```bash
   /mnt/ssd/Projects/b/desktop/run.sh
   # atau
   electron43 /mnt/ssd/Projects/b/desktop
   ```

### Cara Menjalankan di Windows (Windows 10 / 11)
1. Ekstrak file `GESERIN-POS-Kasir-Windows-x64.zip`.
2. Buka folder `win-unpacked`.
3. Klik ganda pada **`GESERIN POS Kasir.exe`**.

### Fitur Khusus Desktop Kasir
- **Preset Pilihan Server**:
  Saat pertama kali dibuka atau jika koneksi terputus, aplikasi menampilkan layar konfigurasi dengan 4 preset instan:
  * *Cloud Online (HTTPS)*: `https://kasir.abilex.my.id`
  * *Local Server (Port 3000)*: `http://localhost:3000/kasir`
  * *Wi-Fi LAN Server*: `http://192.168.1.101:3000/kasir`
  * *Native Express (Port 1234)*: `http://localhost:1234/kasir`
- **Pencetakan Struk Otomatis (Silent Printing)**:
  Mendukung cetak langsung ke printer thermal (ESC/POS 58mm/80mm) tanpa perlu menampilkan dialog print browser.
- **Tombol Pintas (Keyboard Shortcuts)**:
  * `F11`: Aktifkan / Matikan Kiosk Fullscreen (tampilan penuh kasir layar sentuh).
  * `F2`: Buka menu ganti alamat server kasir.
  * `F5` / `Ctrl+R`: Muat ulang halaman kasir.

