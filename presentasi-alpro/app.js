/**
 * ==============================================================================
 * GESERIN POS — PROYEK TUGAS ALGORITMA DAN PEMROGRAMAN
 * File: app.js
 * Tim Pengembang: 5 Orang Mahasiswa
 * 
 * Konsep Algoritma & Struktur Data yang Digunakan:
 * 1. Array & Object Data Structures: Penyimpanan master menu, keranjang, antrean.
 * 2. Linear Search & Filtering: Pencarian menu makanan/minuman secara instan.
 * 3. Accumulator Pattern (Reduksi Total): Perhitungan subtotal, diskon, & kembalian.
 * 4. Queue Data Structure (FIFO Simulation): Antrean pesanan masuk dari pembeli.
 * 5. LocalStorage Serialization: Penyimpanan data browser via JSON.stringify/parse.
 * ==============================================================================
 */

// ==========================================
// 1. MASTER DATA MENU MAKANAN & MINUMAN
// ==========================================
const MASTER_MENU = [
  // Kategori: Makanan (Mie Pedas ala Gacoan)
  { id: 1, name: "Mie Gacoan (Manis Pedas)", category: "Makanan", price: 12000, desc: "Mie kenyal pedas manis + pangsit goreng + ayam cincang", unit: "porsi" },
  { id: 2, name: "Mie Hompimpa (Asin Pedas)", category: "Makanan", price: 12000, desc: "Mie gurih asin pedas berlevel + pangsit goreng renyah", unit: "porsi" },
  { id: 3, name: "Mie Suit (Original Gurih)", category: "Makanan", price: 11000, desc: "Mie gurih tidak pedas, cocok untuk yang tidak tahan cabe", unit: "porsi" },
  
  // Kategori: Dimsum & Cemilan
  { id: 4, name: "Udang Keju", category: "Dimsum", price: 10000, desc: "Dimsum udang isi keju lumer meleleh (3 pcs)", unit: "porsi" },
  { id: 5, name: "Udang Rambutan", category: "Dimsum", price: 10000, desc: "Bola udang krispi dengan balutan kulit pangsit renyah", unit: "porsi" },
  { id: 6, name: "Pangsit Goreng", category: "Dimsum", price: 10000, desc: "Pangsit isi ayam udang goreng ekstra gurih", unit: "porsi" },
  { id: 7, name: "Siomay Ayam", category: "Dimsum", price: 9000, desc: "Siomay kukus lembut isi daging ayam segar", unit: "porsi" },

  // Kategori: Minuman
  { id: 8, name: "Es Gobak Sodor", category: "Minuman", price: 9000, desc: "Es buah manis segar dengan cincau dan selasih", unit: "gelas" },
  { id: 9, name: "Es Teklek", category: "Minuman", price: 7000, desc: "Minuman segar perpaduan susu kental manis dan aneka topping", unit: "gelas" },
  { id: 10, name: "Es Petak Umpet", category: "Minuman", price: 6000, desc: "Es jeruk nipis dingin manis asam segar", unit: "gelas" },
  { id: 11, name: "Fruit Tea Dingin", category: "Minuman", price: 5000, desc: "Teh rasa buah segar kemasan botol", unit: "500ml" },
  { id: 12, name: "Air Mineral", category: "Minuman", price: 4000, desc: "Air mineral higienis dingin 600ml", unit: "botol" },

  // Menu Spesial (Sesuai Referensi PDF Kasir UI)
  { id: 13, name: "Pisang Manis", category: "Makanan", price: 100, desc: "Menu ikonik GESERIN (Rp 100 sesuai referensi PDF)", unit: "pcs" }
];

// Daftar Voucher Promo Aktif
const MASTER_VOUCHERS = [
  { code: "KIMPUL_SUKA", type: "PERCENT", value: 10, minPurchase: 0, label: "Diskon 10% (Kode Referensi PDF)" },
  { code: "HEMAT10", type: "PERCENT", value: 10, minPurchase: 20000, label: "Diskon 10% min. belanja 20rb" },
  { code: "MIE50", type: "FIXED", value: 5000, minPurchase: 30000, label: "Potongan Rp 5.000 min. belanja 30rb" }
];

// ==========================================
// 2. STATE APLIKASI (Penyimpanan Data Lokal)
// ==========================================
const AppState = {
  activeMode: "pembeli",   // 'pembeli' (Customer POV) atau 'kasir' (Cashier POV)
  activeCategory: "Semua", // Filter kategori saat ini
  searchKeyword: "",       // Kata kunci pencarian saat ini
  cart: {},                // Objek keranjang: { [productId]: { product, quantity, note } }
  appliedVoucher: null,    // Voucher yang sedang terpasang
  customerName: "",        // Nama pembeli (default: 'qina')
  tableNumber: "",         // Nomor meja (opsional)
  orders: [],              // Antrean pesanan: list pesanan masuk [ { id, queueNumber, ... } ]
  activeReceipt: null      // Struk pesanan yang sedang ditampilkan
};

// ==========================================
// 3. ALGORITMA PERSISTENCE (LocalStorage)
// ==========================================

/**
 * Menyimpan data antrean dan riwayat transaksi ke localStorage
 * Algoritma: Serialisasi Objek JSON ke String
 */
function saveStateToStorage() {
  try {
    localStorage.setItem("geserin_orders", JSON.stringify(AppState.orders));
  } catch (err) {
    console.error("Gagal menyimpan ke LocalStorage:", err);
  }
}

/**
 * Membaca data antrean dari localStorage saat web pertama dibuka
 * Algoritma: Deserialisasi String JSON ke Objek JavaScript
 */
function loadStateFromStorage() {
  try {
    const saved =
      localStorage.getItem("geserin_orders") ||
      localStorage.getItem("cuukimai_orders");
    if (saved) {
      AppState.orders = JSON.parse(saved);
    }
  } catch (err) {
    console.error("Gagal membaca LocalStorage:", err);
    AppState.orders = [];
  }
}

// ==========================================
// 4. ALGORITMA PENCARIAN & FILTERING MENU
// ==========================================

/**
 * Algoritma: Linear Search & Array Filtering
 * Menelusuri seluruh data MASTER_MENU untuk mencocokkan kata kunci dan kategori.
 */
function filterMenu() {
  const keyword = AppState.searchKeyword.toLowerCase().trim();
  const category = AppState.activeCategory;

  return MASTER_MENU.filter((item) => {
    // 1. Cek Kategori
    const matchCategory = (category === "Semua") || (item.category === category);
    
    // 2. Cek Kata Kunci (Linear Search pada string)
    const matchKeyword = (keyword === "") || 
      item.name.toLowerCase().includes(keyword) || 
      item.desc.toLowerCase().includes(keyword);

    return matchCategory && matchKeyword;
  });
}

// ==========================================
// 5. ALGORITMA KALKULASI KERANJANG (Accumulator)
// ==========================================

/**
 * Algoritma: Pola Akumulator (Reduction)
 * Mengakumulasikan subtotal, jumlah kuantitas, dan potongan diskon secara linier O(N).
 */
function calculateCartTotals() {
  let subtotal = 0;
  let totalQty = 0;

  // Akumulasi harga x kuantitas
  for (const id in AppState.cart) {
    const item = AppState.cart[id];
    subtotal += item.product.price * item.quantity;
    totalQty += item.quantity;
  }

  // Hitung Diskon Voucher jika ada
  let discountAmount = 0;
  let discountPercent = 0;

  if (AppState.appliedVoucher) {
    if (AppState.appliedVoucher.type === "PERCENT") {
      discountPercent = AppState.appliedVoucher.value;
      discountAmount = Math.round((subtotal * discountPercent) / 100);
    } else {
      discountAmount = AppState.appliedVoucher.value;
      discountPercent = subtotal > 0 ? Math.round((discountAmount / subtotal) * 100) : 0;
    }
    // Diskon maksimal sebesar subtotal
    if (discountAmount > subtotal) discountAmount = subtotal;
  }

  const grandTotal = Math.max(0, subtotal - discountAmount);

  return {
    subtotal,
    discountAmount,
    discountPercent,
    grandTotal,
    totalQty
  };
}

// ==========================================
// 6. RENDER TAMPILAN (DOM MANIPULATION)
// ==========================================

/**
 * Merender kartu-kartu menu makanan di sisi kiri
 */
function renderMenuGrid() {
  const grid = document.getElementById("menu-grid");
  if (!grid) return;

  const items = filterMenu();

  if (items.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #94a3b8;">
        Menu tidak ditemukan dengan kata kunci "${AppState.searchKeyword}".
      </div>
    `;
    return;
  }

  grid.innerHTML = items.map((item) => {
    const cartItem = AppState.cart[item.id];
    const currentQty = cartItem ? cartItem.quantity : 0;

    return `
      <div class="menu-card">
        <div class="menu-img-box">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; background: #f1f5f9; color: #475569; font-family: monospace;">${item.category}</span>
        </div>
        <div class="menu-name">${item.name}</div>
        <div class="menu-desc">${item.desc}</div>
        <div class="menu-price">Rp ${item.price.toLocaleString("id-ID")}</div>
        
        <!-- Stepper Kuantitas: [-] [qty] [+] Sesuai Halaman 2 PDF -->
        <div class="stepper-control">
          <button class="stepper-btn" onclick="decrementItem(${item.id})">-</button>
          <span>${currentQty}</span>
          <button class="stepper-btn" onclick="incrementItem(${item.id})">+</button>
        </div>
      </div>
    `;
  }).join("");
}

/**
 * Merender daftar belanjaan di panel kanan (GESERIN Cart)
 */
function renderCart() {
  const list = document.getElementById("cart-items-list");
  const subtotalEl = document.getElementById("cart-subtotal");
  const discountRow = document.getElementById("cart-discount-row");
  const discountEl = document.getElementById("cart-discount");
  const grandTotalEl = document.getElementById("cart-grand-total");
  const badgeQtyEl = document.getElementById("cart-badge-qty");

  const { subtotal, discountAmount, discountPercent, grandTotal, totalQty } = calculateCartTotals();

  if (subtotalEl) subtotalEl.textContent = `Rp ${subtotal.toLocaleString("id-ID")}`;
  if (grandTotalEl) grandTotalEl.textContent = `Rp ${grandTotal.toLocaleString("id-ID")}`;
  if (badgeQtyEl) badgeQtyEl.textContent = `${totalQty} Qty`;

  if (discountRow && discountEl) {
    if (discountAmount > 0) {
      discountRow.style.display = "flex";
      discountEl.textContent = `- Rp ${discountAmount.toLocaleString("id-ID")} (${discountPercent}%)`;
    } else {
      discountRow.style.display = "none";
    }
  }

  if (!list) return;

  const itemKeys = Object.keys(AppState.cart);
  if (itemKeys.length === 0) {
    list.innerHTML = `
      <div style="text-align: center; padding: 24px 8px; color: #94a3b8; font-size: 13px;">
        Keranjang kosong.<br>Pilih menu makanan di sebelah kiri.
      </div>
    `;
    return;
  }

  let index = 1;
  let html = "";
  for (const id in AppState.cart) {
    const item = AppState.cart[id];
    const totalItemPrice = item.product.price * item.quantity;
    html += `
      <div class="cart-item-row">
        <div style="flex: 1; padding-right: 8px;">
          <div style="font-weight: 700;">${index}. ${item.product.name}</div>
          <div style="font-size: 11px; color: #64748b;">
            ${item.quantity} x Rp ${item.product.price.toLocaleString("id-ID")}
          </div>
        </div>
        <div style="text-align: right; font-weight: 700;">
          Rp ${totalItemPrice.toLocaleString("id-ID")}
          <button onclick="removeItem(${id})" style="color: #ef4444; border: none; background: none; cursor: pointer; margin-left: 6px; font-weight: bold;">&times;</button>
        </div>
      </div>
    `;
    index++;
  }
  list.innerHTML = html;
}

// ==========================================
// 7. MANIPULASI ITEM KERANJANG
// ==========================================

function incrementItem(productId) {
  const product = MASTER_MENU.find((p) => p.id === productId);
  if (!product) return;

  if (!AppState.cart[productId]) {
    AppState.cart[productId] = {
      product,
      quantity: 1,
      note: ""
    };
  } else {
    AppState.cart[productId].quantity += 1;
  }

  renderMenuGrid();
  renderCart();
}

function decrementItem(productId) {
  if (!AppState.cart[productId]) return;

  if (AppState.cart[productId].quantity <= 1) {
    delete AppState.cart[productId];
  } else {
    AppState.cart[productId].quantity -= 1;
  }

  renderMenuGrid();
  renderCart();
}

function removeItem(productId) {
  delete AppState.cart[productId];
  renderMenuGrid();
  renderCart();
}

// ==========================================
// 8. ALGORITMA VOUCHER PROMO
// ==========================================

function applyVoucherCode() {
  const input = document.getElementById("input-voucher");
  const statusEl = document.getElementById("voucher-status");
  if (!input) return;

  const code = input.value.trim().toUpperCase();
  if (!code) {
    AppState.appliedVoucher = null;
    if (statusEl) statusEl.textContent = "";
    renderCart();
    return;
  }

  const { subtotal } = calculateCartTotals();
  if (subtotal === 0) {
    showToast("Pilih menu makanan terlebih dahulu!");
    return;
  }

  // Linear Search pada MASTER_VOUCHERS
  const foundVoucher = MASTER_VOUCHERS.find((v) => v.code === code);

  if (!foundVoucher) {
    if (statusEl) {
      statusEl.style.color = "#ef4444";
      statusEl.textContent = "Kode voucher tidak ditemukan.";
    }
    AppState.appliedVoucher = null;
    renderCart();
    return;
  }

  // Validasi Minimal Belanja
  if (subtotal < foundVoucher.minPurchase) {
    if (statusEl) {
      statusEl.style.color = "#ef4444";
      statusEl.textContent = `Min. belanja Rp ${foundVoucher.minPurchase.toLocaleString("id-ID")} untuk voucher ini.`;
    }
    AppState.appliedVoucher = null;
    renderCart();
    return;
  }

  AppState.appliedVoucher = foundVoucher;
  if (statusEl) {
    statusEl.style.color = "#10b981";
    statusEl.textContent = `Voucher ${foundVoucher.code} Aktif: ${foundVoucher.label}`;
  }
  showToast(`Voucher ${foundVoucher.code} berhasil dipasang!`);
  renderCart();
}

// ==========================================
// 9. ALGORITMA PEMESANAN PEMBELI (POV PEMBELI)
// ==========================================

/**
 * Pembeli menekan tombol 'Pesan Makanan (Bayar Cash di Kasir)'
 * Algoritma: Pembentukan Objek Pesanan baru, penomoran antrean (Queue FIFO),
 *            dan penyimpanan ke antrean pesanan kasir.
 */
let isSubmittingAlproOrder = false;
let lastAlproOrderTime = 0;

function submitCustomerOrder() {
  const itemKeys = Object.keys(AppState.cart);
  if (itemKeys.length === 0) {
    showToast("Keranjang belanja masih kosong! Pilih menu makanan terlebih dahulu.");
    return;
  }

  const nowTime = Date.now();
  if (isSubmittingAlproOrder || nowTime - lastAlproOrderTime < 2500) {
    return; // Cegah pemesanan ganda dalam tempo cepat
  }
  isSubmittingAlproOrder = true;
  lastAlproOrderTime = nowTime;
  setTimeout(() => { isSubmittingAlproOrder = false; }, 1500);

  const nameInput = document.getElementById("customer-name");
  const tableInput = document.getElementById("customer-table");

  const customerName = nameInput?.value.trim() || "qina (pelanggan)";
  const tableNumber = tableInput?.value.trim() || "-";

  const totals = calculateCartTotals();

  // Generator Kode Pesanan & Nomor Antrean Sesuai Halaman 5 PDF
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  const orderCode = `ORD-${dateStr}-${randomPart}`;
  
  // Nomor urutan antrean FIFO (No 0-1, No 0-2, No 0-3...)
  const queueIndex = AppState.orders.length + 1;
  const queueNumber = `No 0-${queueIndex} (antrean/urutan)`;

  // Simpan rincian item pesanan
  const orderItems = [];
  for (const id in AppState.cart) {
    const item = AppState.cart[id];
    orderItems.push({
      productId: item.product.id,
      name: item.product.name,
      price: item.product.price,
      quantity: item.quantity,
      unit: item.product.unit,
      subtotal: item.product.price * item.quantity
    });
  }

  // Buat Objek Pesanan Baru
  const newOrder = {
    id: Date.now(),
    orderCode,
    queueNumber,
    customerName,
    tableNumber,
    date: now.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "2-digit" }),
    time: now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    items: orderItems,
    subtotal: totals.subtotal,
    discountAmount: totals.discountAmount,
    discountPercent: totals.discountPercent,
    voucherCode: AppState.appliedVoucher ? AppState.appliedVoucher.code : null,
    grandTotal: totals.grandTotal,
    totalQty: totals.totalQty,
    status: "MENUNGGU_PEMBAYARAN_KASIR", // Status pesanan belum dibayar ke kasir
    paidAmount: 0,
    change: 0,
    cashierName: "caitly(kasir)"
  };

  // Masukkan ke Antrean Pesanan (Queue FIFO)
  AppState.orders.push(newOrder);
  saveStateToStorage();

  // Reset keranjang belanja
  AppState.cart = {};
  AppState.appliedVoucher = null;
  const voucherInput = document.getElementById("input-voucher");
  const voucherStatus = document.getElementById("voucher-status");
  if (voucherInput) voucherInput.value = "";
  if (voucherStatus) voucherStatus.textContent = "";

  renderMenuGrid();
  renderCart();

  // Tampilkan Halaman Status Pesanan (New Page!)
  AppState.currentTrackingOrderId = newOrder.id;
  AppState.lastKnownStatus = newOrder.status;
  showOrderTrackingView(newOrder);

  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
}

/**
 * Menampilkan Halaman Status Pesanan (Dedicated Tracking Page)
 */
function showOrderTrackingView(order) {
  const viewPembeli = document.getElementById("view-pembeli");
  const viewKasir = document.getElementById("view-kasir");
  const viewTracking = document.getElementById("view-order-tracking");

  if (viewPembeli) viewPembeli.style.display = "none";
  if (viewKasir) viewKasir.style.display = "none";
  if (viewTracking) viewTracking.style.display = "block";

  document.getElementById("tracking-queue-number").textContent = order.queueNumber;
  document.getElementById("tracking-order-code").textContent = order.orderCode;
  document.getElementById("tracking-customer-name").textContent = order.customerName;
  document.getElementById("tracking-table-number").textContent = `Meja ${order.tableNumber || "-"}`;
  document.getElementById("tracking-time").textContent = order.time;
  document.getElementById("tracking-total-bill").textContent = `Rp ${order.grandTotal.toLocaleString("id-ID")}`;

  const itemsContainer = document.getElementById("tracking-items-list");
  if (itemsContainer) {
    itemsContainer.innerHTML = order.items.map((i) => `
      <div style="display: flex; justify-content: space-between; font-size: 12px;">
        <span>${i.name} (${i.quantity}x ${i.unit})</span>
        <span style="font-weight: 700;">Rp ${i.subtotal.toLocaleString("id-ID")}</span>
      </div>
    `).join("");
  }

  updateTrackingUI(order.status || "MENUNGGU_PEMBAYARAN_KASIR", order);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function returnToMenuAlpro() {
  const viewPembeli = document.getElementById("view-pembeli");
  const viewTracking = document.getElementById("view-order-tracking");
  if (viewTracking) viewTracking.style.display = "none";
  if (viewPembeli) viewPembeli.style.display = "block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateTrackingUI(status, order) {
  const progressBar = document.getElementById("step-progress-bar-alpro");
  const circle2 = document.getElementById("step-circle-alpro-2");
  const label2 = document.getElementById("step-label-alpro-2");
  const circle3 = document.getElementById("step-circle-alpro-3");
  const label3 = document.getElementById("step-label-alpro-3");
  const circle4 = document.getElementById("step-circle-alpro-4");
  const label4 = document.getElementById("step-label-alpro-4");

  const banner = document.getElementById("tracking-banner-box");
  const icon = document.getElementById("tracking-banner-icon");
  const title = document.getElementById("tracking-banner-title");
  const desc = document.getElementById("tracking-banner-desc");

  if (!circle2) return;

  if (status === "MENUNGGU_PEMBAYARAN_KASIR") {
    if (progressBar) progressBar.style.width = "25%";
    circle2.style.background = "#f59e0b";
    circle2.textContent = "2";
    label2.style.color = "#b45309";

    circle3.style.background = "#e2e8f0";
    circle3.style.color = "#64748b";
    circle3.textContent = "3";
    label3.style.color = "#94a3b8";

    circle4.style.background = "#e2e8f0";
    circle4.style.color = "#64748b";
    circle4.textContent = "4";
    label4.style.color = "#94a3b8";

    banner.style.borderColor = "#f59e0b";
    banner.style.background = "#fffbeb";
    icon.textContent = "⏳";
    title.style.color = "#92400e";
    title.textContent = "Menunggu Pembayaran di Meja Kasir";
    desc.style.color = "#b45309";
    desc.innerHTML = `Silakan hampiri meja kasir dan sebutkan <strong>Nomor Antrean Anda</strong> di bawah ini untuk membayar tunai <strong>(Rp ${order.grandTotal.toLocaleString("id-ID")})</strong>.`;

  } else if (status === "SEDANG_DIMASAK") {
    if (progressBar) progressBar.style.width = "66%";
    circle2.style.background = "#000000";
    circle2.textContent = "✓";
    label2.style.color = "#000000";

    circle3.style.background = "#2563eb";
    circle3.style.color = "#ffffff";
    circle3.textContent = "3";
    label3.style.color = "#1d4ed8";

    circle4.style.background = "#e2e8f0";
    circle4.style.color = "#64748b";
    circle4.textContent = "4";
    label4.style.color = "#94a3b8";

    banner.style.borderColor = "#3b82f6";
    banner.style.background = "#eff6ff";
    icon.textContent = "SEDANG DIMASAK"; icon.style.fontSize = "11px"; icon.style.fontWeight = "800";
    title.style.color = "#1e3a8a";
    title.textContent = "Pembayaran Diterima! Makanan Sedang Dimasak";
    desc.style.color = "#1d4ed8";
    desc.innerHTML = `Terima kasih! Pembayaran tunai telah diterima kasir. Silakan kembali duduk di <strong>Meja ${order.tableNumber || "-"}</strong>, pesanan sedang disiapkan koki di dapur.`;

  } else if (status === "SIAP_DIAMBIL" || status === "SELESAI_LUNAS") {
    if (progressBar) progressBar.style.width = "100%";
    circle2.style.background = "#000000";
    circle2.textContent = "✓";
    label2.style.color = "#000000";

    circle3.style.background = "#000000";
    circle3.textContent = "✓";
    label3.style.color = "#000000";

    circle4.style.background = "#10b981";
    circle4.style.color = "#ffffff";
    circle4.textContent = "4";
    label4.style.color = "#047857";

    banner.style.borderColor = "#10b981";
    banner.style.background = "#ecfdf5";
    icon.textContent = "PESANAN SELESAI"; icon.style.fontSize = "11px"; icon.style.fontWeight = "800";
    title.style.color = "#064e3b";
    title.textContent = "Hore! Makanan Anda Telah Siap!";
    desc.style.color = "#047857";
    desc.innerHTML = `Nomor Antrean <strong>${order.queueNumber}</strong> telah selesai dimasak! Silakan ambil pesanan Anda di meja kasir / pengambilan, atau tunggu staf membawakan ke meja Anda.`;
  }
}

function playReadyChimeAlpro() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.25, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.8);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(880, now + 0.2);
    gain2.gain.setValueAtTime(0.3, now + 0.2);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.2);
    osc2.stop(now + 1.2);
  } catch (err) {
    console.log("Audio chime error:", err);
  }
}

function testReadyChimeAlpro() {
  playReadyChimeAlpro();
  showToast("Suara lonceng pesanan siap berhasil diuji coba.");
}

function triggerAlproNotification(title, body) {
  playReadyChimeAlpro();
  if (navigator.vibrate) {
    navigator.vibrate([200, 100, 200]);
  }
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body });
    } catch {}
  }
}

// ==========================================
// 10. ALGORITMA KASIR (POV PENGURUS KASIR)
// ==========================================

/**
 * Merender daftar antrean pesanan yang masuk ke meja kasir
 */
function filterCashierQueueByNumber() {
  renderCashierOrders();
}

function renderCashierOrders() {
  const container = document.getElementById("cashier-orders-list");
  if (!container) return;

  const searchInput = document.getElementById("cashier-search-queue-input");
  const keyword = (searchInput?.value || "").toLowerCase().trim();

  let orders = AppState.orders;
  if (keyword) {
    orders = orders.filter((ord) => {
      const qNum = (ord.queueNumber || "").toLowerCase();
      const code = (ord.orderCode || "").toLowerCase();
      const cust = (ord.customerName || "").toLowerCase();
      const table = (ord.tableNumber || "").toLowerCase();
      return (
        qNum.includes(keyword) ||
        code.includes(keyword) ||
        cust.includes(keyword) ||
        table.includes(keyword)
      );
    });
  }

  if (orders.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 40px; color: #94a3b8;">
        ${keyword ? `Tidak ada antrean yang cocok dengan "${keyword}".` : "Belum ada pesanan masuk dari pembeli."}
      </div>
    `;
    return;
  }

  container.innerHTML = orders.map((ord) => {
    let statusBadge = "";
    let actionButtons = "";

    if (ord.status === "MENUNGGU_PEMBAYARAN_KASIR") {
      statusBadge = `
        <span style="font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 9999px; background: #fef3c7; color: #92400e;">
          ⏳ MENUNGGU KASIR (CASH)
        </span>
      `;
      actionButtons = `
        <button onclick="openCashierPaymentModal(${ord.id})" style="padding: 6px 14px; background: #000000; color: #ffffff; border: none; border-radius: 6px; font-size: 12px; font-weight: 700; cursor: pointer;">
          Terima Pembayaran Cash
        </button>
      `;
    } else if (ord.status === "SEDANG_DIMASAK") {
      statusBadge = `
        <span style="font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 9999px; background: #dbeafe; color: #1e40af;">
          SEDANG DIMASAK
        </span>
      `;
      actionButtons = `
        <button onclick="markFoodReadyAlpro(${ord.id})" style="padding: 6px 14px; background: #2563eb; color: #ffffff; border: none; border-radius: 6px; font-size: 12px; font-weight: 700; cursor: pointer;">
          Tandai Makanan Telah Siap
        </button>
      `;
    } else {
      statusBadge = `
        <span style="font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 9999px; background: #dcfce7; color: #166534;">
          SIAP DIAMBIL (LUNAS)
        </span>
      `;
      actionButtons = `
        <button onclick="openReceiptModalFromOrder(${ord.id})" style="padding: 6px 14px; background: #ffffff; color: #000000; border: 1px solid #000000; border-radius: 6px; font-size: 12px; font-weight: 700; cursor: pointer;">
          Lihat / Cetak Struk
        </button>
      `;
    }

    return `
      <div style="background: #ffffff; border: 2px solid ${ord.status === "MENUNGGU_PEMBAYARAN_KASIR" ? "#000000" : "#cbd5e1"}; border-radius: 12px; padding: 16px; margin-bottom: 12px; display: flex; flex-direction: column; gap: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div>
            <span style="font-size: 16px; font-weight: 800; font-family: Playfair Display, Georgia, serif;">${ord.queueNumber}</span>
            <span style="font-size: 12px; color: #64748b; margin-left: 8px;">(${ord.orderCode})</span>
          </div>
          ${statusBadge}
        </div>

        <div style="font-size: 13px; color: #334155;">
          <strong>Pelanggan:</strong> ${ord.customerName} | <strong>Meja:</strong> ${ord.tableNumber} | <strong>Waktu:</strong> ${ord.time}
        </div>

        <div style="font-size: 12px; background: #f8fafc; padding: 8px; border-radius: 6px;">
          ${ord.items.map((i) => `${i.name} (x${i.quantity})`).join(", ")}
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed #cbd5e1; padding-top: 8px; margin-top: 4px;">
          <div style="font-size: 15px; font-weight: 800;">
            Total: Rp ${ord.grandTotal.toLocaleString("id-ID")}
          </div>
          <div>
            ${actionButtons}
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function markFoodReadyAlpro(orderId) {
  const order = AppState.orders.find((o) => o.id === orderId);
  if (!order) return;

  order.status = "SIAP_DIAMBIL";
  saveStateToStorage();
  renderCashierOrders();

  if (AppState.currentTrackingOrderId === orderId) {
    updateTrackingUI("SIAP_DIAMBIL", order);
  }

  triggerAlproNotification("Makanan Siap", `Nomor antrean ${order.queueNumber} siap diambil!`);
  showToast("Status pesanan diubah: Makanan Siap Diambil");
}


let currentProcessingOrderId = null;

function openCashierPaymentModal(orderId) {
  const order = AppState.orders.find((o) => o.id === orderId);
  if (!order) return;

  currentProcessingOrderId = orderId;
  const modal = document.getElementById("cashier-pay-modal");
  if (!modal) return;

  document.getElementById("cashier-pay-queue").textContent = order.queueNumber;
  document.getElementById("cashier-pay-customer").textContent = order.customerName;
  document.getElementById("cashier-pay-total").textContent = `Rp ${order.grandTotal.toLocaleString("id-ID")}`;

  const paidInput = document.getElementById("cashier-paid-input");
  const changeEl = document.getElementById("cashier-change-preview");

  if (paidInput) {
    paidInput.value = "";
    paidInput.focus();
    paidInput.oninput = () => {
      const paid = Number(paidInput.value) || 0;
      const change = Math.max(0, paid - order.grandTotal);
      if (changeEl) changeEl.textContent = `Rp ${change.toLocaleString("id-ID")}`;
    };
  }

  modal.style.display = "flex";
}

function closeCashierPaymentModal() {
  const modal = document.getElementById("cashier-pay-modal");
  if (modal) modal.style.display = "none";
  currentProcessingOrderId = null;
}

/**
 * Kasir Mengonfirmasi Pembayaran Tunai Diterima
 * Algoritma: Update Status Pesanan, Kalkulasi Uang Kembalian, dan Terbitkan Struk
 */
function confirmCashierPayment() {
  const order = AppState.orders.find((o) => o.id === currentProcessingOrderId);
  if (!order) return;

  const paidInput = document.getElementById("cashier-paid-input");
  const paidAmount = Number(paidInput?.value) || 0;

  if (paidAmount < order.grandTotal) {
    showToast(`Uang tunai kurang! Total tagihan: Rp ${order.grandTotal.toLocaleString("id-ID")}`);
    paidInput?.focus();
    return;
  }

  // Update status pesanan jadi Sedang Dimasak di Dapur
  order.status = "SEDANG_DIMASAK";
  order.paidAmount = paidAmount;
  order.change = paidAmount - order.grandTotal;
  order.cashierName = "caitly(kasir)";

  saveStateToStorage();
  closeCashierPaymentModal();
  renderCashierOrders();

  // Buka Struk Kasir Termal Resmi (Sesuai Halaman 5 PDF)
  openReceiptModalFromOrder(order.id);
  showToast("Pembayaran pesanan berhasil dikonfirmasi!");
}

// ==========================================
// 11. STRUK KASIR RESMI (HALAMAN 5 PDF)
// ==========================================

function openReceiptModalFromOrder(orderId) {
  const order = AppState.orders.find((o) => o.id === orderId);
  if (!order) return;

  const modal = document.getElementById("receipt-modal");
  if (!modal) return;

  document.getElementById("receipt-queue").textContent = order.queueNumber;
  document.getElementById("receipt-date").textContent = order.date;
  document.getElementById("receipt-time").textContent = order.time;
  document.getElementById("receipt-cashier").textContent = order.cashierName;
  document.getElementById("receipt-customer").textContent = `${order.customerName} (Meja ${order.tableNumber})`;

  const itemsContainer = document.getElementById("receipt-items-container");
  if (itemsContainer) {
    itemsContainer.innerHTML = order.items.map((item) => `
      <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
        <div style="flex: 1;">
          <div style="font-weight: 700;">1. ${item.name}</div>
          <div style="font-size: 11px; color: #64748b;">${item.quantity}x ${item.unit} x ${item.price.toLocaleString("id-ID")}</div>
        </div>
        <div style="font-weight: 700; white-space: nowrap;">
          RP. ${item.subtotal.toLocaleString("id-ID")}
        </div>
      </div>
    `).join("");
  }

  document.getElementById("receipt-qty").textContent = order.totalQty;
  document.getElementById("receipt-subtotal").textContent = `Rp.${order.subtotal.toLocaleString("id-ID")}`;

  const discountRow = document.getElementById("receipt-discount-row");
  if (order.discountAmount > 0) {
    discountRow.style.display = "flex";
    document.getElementById("receipt-discount-pct").textContent = `${order.discountPercent} %`;
    document.getElementById("receipt-discount-amt").textContent = `Rp.${order.discountAmount.toLocaleString("id-ID")}`;
  } else {
    discountRow.style.display = "none";
  }

  document.getElementById("receipt-total").textContent = `Rp ${order.grandTotal.toLocaleString("id-ID")}`;
  document.getElementById("receipt-paid").textContent = `Rp.${order.paidAmount.toLocaleString("id-ID")}`;
  document.getElementById("receipt-change").textContent = `Rp.${order.change.toLocaleString("id-ID")}`;

  modal.style.display = "flex";
}

function closeReceiptModal() {
  const modal = document.getElementById("receipt-modal");
  if (modal) modal.style.display = "none";
}

// ==========================================
// 12. SWITCH MODE (POV PEMBELI VS KASIR)
// ==========================================

function switchAppMode(mode) {
  AppState.activeMode = mode;

  const btnPembeli = document.getElementById("mode-btn-pembeli");
  const btnKasir = document.getElementById("mode-btn-kasir");
  const viewPembeli = document.getElementById("view-pembeli");
  const viewKasir = document.getElementById("view-kasir");

  if (mode === "pembeli") {
    btnPembeli?.classList.add("active");
    btnKasir?.classList.remove("active");
    if (viewPembeli) viewPembeli.style.display = "block";
    if (viewKasir) viewKasir.style.display = "none";
    renderMenuGrid();
    renderCart();
  } else {
    btnKasir?.classList.add("active");
    btnPembeli?.classList.remove("active");
    if (viewPembeli) viewPembeli.style.display = "none";
    if (viewKasir) viewKasir.style.display = "block";
    renderCashierOrders();
  }
}

// ==========================================
// 13. TOAST NOTIFIKASI (Anti-Spam, Max 2 Ditampilkan)
// ==========================================

let lastAlproToastMsg = "";
let lastAlproToastTime = 0;

function showToast(message) {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const now = Date.now();
  if (message === lastAlproToastMsg && now - lastAlproToastTime < 2500) {
    return; // Cegah spam notifikasi yang sama berulang kali
  }
  lastAlproToastMsg = message;
  lastAlproToastTime = now;

  // Batasi maksimal 2 notifikasi agar tidak menumpuk di layar
  while (container.children.length >= 2) {
    container.firstElementChild.remove();
  }

  const toast = document.createElement("div");
  toast.className = "toast-box";
  toast.textContent = message;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 250);
  }, 3000);
}

// ==========================================
// 14. INISIALISASI SAAT HALAMAN DIMUAT
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
  // Polling interval untuk memantau perubahan status pesanan pembeli
  setInterval(() => {
    if (AppState.currentTrackingOrderId) {
      loadStateFromStorage();
      const current = AppState.orders.find((o) => o.id === AppState.currentTrackingOrderId);
      if (current && current.status !== AppState.lastKnownStatus) {
        const prev = AppState.lastKnownStatus;
        AppState.lastKnownStatus = current.status;
        updateTrackingUI(current.status, current);
        if (current.status === "SEDANG_DIMASAK" && prev === "MENUNGGU_PEMBAYARAN_KASIR") {
          showToast("Pembayaran diterima kasir. Makanan sedang dimasak.");
          playReadyChimeAlpro();
        } else if (current.status === "SIAP_DIAMBIL") {
          showToast("Makanan Anda telah siap diambil");
          triggerAlproNotification("Makanan Siap", `Nomor antrean ${current.queueNumber} siap diambil!`);
        }
      }
    }
  }, 1000);
  // 1. Muat antrean tersimpan di localStorage
  loadStateFromStorage();

  // 2. Pasang event listener pencarian dengan debounce sederhana
  const searchInput = document.getElementById("search-input");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      AppState.searchKeyword = e.target.value;
      renderMenuGrid();
    });
  }

  // 3. Pasang event listener filter kategori
  const catButtons = document.querySelectorAll(".cat-btn");
  catButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      catButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      AppState.activeCategory = btn.getAttribute("data-category") || "Semua";
      renderMenuGrid();
    });
  });

  // 4. Render awal tampilan pembeli
  switchAppMode("pembeli");
});