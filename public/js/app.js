// GESERIN POS — Main Application Controller (Vanilla JS)

// State Aplikasi
const state = {
  user: null,
  shift: "Shift 1",
  theme: "white", // 'white' or 'black'
  language: "id", // 'id' or 'eng'
  products: [],
  cart: new Map(), // productId -> { product, quantity }
  appliedVoucher: null,
  paymentMethod: "CASH", // 'CASH' or 'QRIS'
  activeView: "view-kasir",
  currentReceipt: null,
};

// Kamus Bahasa (i18n)
const i18n = {
  id: {
    shift: "shift",
    user: "user",
    password: "password",
    pengguna_admin: "Pengguna (khusus admin)",
    nama_lengkap: "Nama Lengkap",
    tambah_pengguna: "Tambah Pengguna Baru",
    total_barang: "total barang:",
    harga_satuan: "harga satuan barang",
    total_harga: "total harga:",
    total_pemasukan: "Total pemasukan",
    data_stok: "DATA STOK",
    daftar_produk: "Daftar Inventaris Produk",
  },
  eng: {
    shift: "shift",
    user: "user",
    password: "password",
    pengguna_admin: "Users (admin only)",
    nama_lengkap: "Full Name",
    tambah_pengguna: "Add New User",
    total_barang: "total items:",
    harga_satuan: "unit price",
    total_harga: "total price:",
    total_pemasukan: "Total revenue",
    data_stok: "STOCK DATA",
    daftar_produk: "Product Inventory List",
  },
};

// Toast Notification (Dibatasi maksimal 2 notifikasi bertumpuk & anti-spam)
let lastKasirToastMessage = "";
let lastKasirToastTime = 0;

function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const now = Date.now();
  if (message === lastKasirToastMessage && now - lastKasirToastTime < 2500) {
    return; // Cegah duplikasi pesan spam dalam waktu singkat
  }
  lastKasirToastMessage = message;
  lastKasirToastTime = now;

  // Batasi maksimal 2 notifikasi sekaligus agar tidak menumpuk di layar
  while (container.children.length >= 2) {
    container.firstElementChild.remove();
  }

  const toast = document.createElement("div");
  const bg =
    type === "error"
      ? "bg-red-800 text-white border-red-900"
      : type === "success"
      ? "bg-black text-white dark:bg-white dark:text-black border-gray-700"
      : "bg-gray-800 text-white border-gray-700";

  toast.className = `p-3 px-4 rounded-xl border text-xs font-semibold shadow-lg transition-all transform duration-200 pointer-events-auto flex items-center justify-between gap-4 ${bg}`;
  toast.innerHTML = `<span>${message}</span><button onclick="this.parentElement.remove()" class="text-sm font-bold opacity-70 hover:opacity-100">&times;</button>`;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(10px)";
    setTimeout(() => toast.remove(), 250);
  }, 3500);
}

// Format Rupiah
function formatRupiah(num) {
  const val = Number(num) || 0;
  return `Rp. ${val.toLocaleString("id-ID")}`;
}

// ==========================================
// 1. AUTENTIKASI & SHIFT (Halaman 1 PDF)
// ==========================================

function initAuth() {
  const shiftBtn = document.getElementById("btn-toggle-shift");
  const shiftBadge = document.getElementById("login-shift-badge");
  const shifts = ["Shift 1", "Shift 2", "Shift 3"];

  if (shiftBtn) {
    shiftBtn.addEventListener("click", () => {
      const idx = shifts.indexOf(state.shift);
      state.shift = shifts[(idx + 1) % shifts.length];
      if (shiftBadge) shiftBadge.textContent = state.shift;
      TokenStorage.setShift(state.shift);
    });
  }

  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const username = document.getElementById("login-username").value.trim();
      const password = document.getElementById("login-password").value;
      const errorBox = document.getElementById("login-error");

      errorBox.classList.add("hidden");
      errorBox.textContent = "";

      try {
        const result = await api.login({
          username,
          password,
          shift: state.shift,
        });

        TokenStorage.set(result.token);
        TokenStorage.setUser(result.user);
        TokenStorage.setShift(result.shift);

        state.user = result.user;
        state.shift = result.shift;

        showToast(`Selamat datang, ${result.user.full_name}!`, "success");
        switchToApp();
      } catch (err) {
        errorBox.textContent = err.message || "Gagal masuk ke sistem";
        errorBox.classList.remove("hidden");
      }
    });
  }

  const logoutBtn = document.getElementById("btn-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      try {
        await api.logout();
      } catch {
        // Abaikan jika token kedaluwarsa
      }
      TokenStorage.remove();
      state.user = null;
      state.cart.clear();
      state.appliedVoucher = null;
      switchToLogin();
      showToast("Anda telah keluar dari aplikasi", "info");
    });
  }
}

function quickFillLogin(u, p) {
  const uInput = document.getElementById("login-username");
  const pInput = document.getElementById("login-password");
  if (uInput && pInput) {
    uInput.value = u;
    pInput.value = p;
  }
}

function togglePasswordVisibility() {
  const input = document.getElementById("login-password");
  const eyeShow = document.getElementById("eye-icon-show");
  const eyeHide = document.getElementById("eye-icon-hide");
  if (!input) return;

  if (input.type === "password") {
    input.type = "text";
    if (eyeShow) eyeShow.classList.add("hidden");
    if (eyeHide) eyeHide.classList.remove("hidden");
  } else {
    input.type = "password";
    if (eyeShow) eyeShow.classList.remove("hidden");
    if (eyeHide) eyeHide.classList.add("hidden");
  }
}

function switchToLogin() {
  document.getElementById("login-screen").classList.remove("hidden");
  document.getElementById("app-screen").classList.add("hidden");
}

function applyRolePermissions() {
  const role = (state.user?.role || "kasir").toLowerCase();
  const adminElements = document.querySelectorAll('[data-role="admin"]');

  adminElements.forEach((el) => {
    if (role === "admin") {
      el.classList.remove("hidden");
    } else {
      el.classList.add("hidden");
    }
  });

  // Jika kasir mencoba membuka menu admin, alihkan otomatis ke view-kasir
  const adminViews = ["view-home", "view-stok", "view-grafik", "view-voucher"];
  if (role !== "admin" && adminViews.includes(state.activeView)) {
    state.activeView = "view-kasir";
  }
}

function switchToApp() {
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("app-screen").classList.remove("hidden");

  // Perbarui identitas user di sidebar
  const nameEl = document.getElementById("current-user-name");
  const roleEl = document.getElementById("current-user-role");
  const shiftEl = document.getElementById("current-user-shift");
  const topShiftBadge = document.getElementById("topbar-shift-badge");

  if (nameEl) nameEl.textContent = state.user?.full_name || state.user?.username || "Pengguna";
  if (roleEl) roleEl.textContent = state.user?.role || "kasir";
  if (shiftEl) shiftEl.textContent = state.shift || "Shift 1";
  if (topShiftBadge) topShiftBadge.textContent = state.shift || "Shift 1";

  // Terapkan batasan role kasir vs admin
  applyRolePermissions();

  // Muat data awal
  loadProducts();
  switchView(state.activeView);
}

// ==========================================
// 2. NAVIGASI MASTER SIDEBAR (Halaman 8 PDF)
// ==========================================

function toggleSidebar(forceState) {
  const sidebar = document.getElementById("app-sidebar");
  const backdrop = document.getElementById("sidebar-backdrop");
  if (!sidebar) return;

  const isMobile = window.innerWidth < 768;

  if (isMobile) {
    const shouldOpen =
      forceState !== undefined
        ? forceState
        : !sidebar.classList.contains("sidebar-open");
    if (shouldOpen) {
      sidebar.classList.add("sidebar-open");
      if (backdrop) backdrop.classList.remove("hidden");
    } else {
      sidebar.classList.remove("sidebar-open");
      if (backdrop) backdrop.classList.add("hidden");
    }
  } else {
    // Desktop toggle: collapse / expand
    const shouldCollapse =
      forceState !== undefined
        ? !forceState
        : !sidebar.classList.contains("sidebar-collapsed");
    if (shouldCollapse) {
      sidebar.classList.add("sidebar-collapsed");
      localStorage.setItem("geserin_sidebar_collapsed", "true");
    } else {
      sidebar.classList.remove("sidebar-collapsed");
      localStorage.setItem("geserin_sidebar_collapsed", "false");
    }
  }
}

function initNavigation() {
  const navButtons = document.querySelectorAll(".sidebar-item");
  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-target");
      if (targetId) switchView(targetId);
    });
  });

  // Restore preferensi sidebar desktop
  const savedCollapsed =
    localStorage.getItem("geserin_sidebar_collapsed") ||
    localStorage.getItem("cuukimai_sidebar_collapsed");
  if (savedCollapsed === "true" && window.innerWidth >= 768) {
    const sidebar = document.getElementById("app-sidebar");
    if (sidebar) sidebar.classList.add("sidebar-collapsed");
  }
}

function switchView(viewId) {
  // Cegah kasir mengakses menu khusus admin
  const adminViews = ["view-home", "view-stok", "view-grafik", "view-voucher"];
  const userRole = (state.user?.role || "kasir").toLowerCase();
  if (userRole !== "admin" && adminViews.includes(viewId)) {
    showToast("Akses ditolak: Fitur ini khusus untuk Administrator", "error");
    viewId = "view-kasir";
  }

  state.activeView = viewId;

  // Sembunyikan semua tampilan
  document.querySelectorAll(".content-view").forEach((view) => {
    view.classList.add("hidden");
  });

  // Tampilkan tampilan aktif
  const targetView = document.getElementById(viewId);
  if (targetView) targetView.classList.remove("hidden");

  // Perbarui breadcrumb judul di top bar
  const viewTitles = {
    "view-home": "Kelola Pengguna",
    "view-kasir": "Menu & Kasir",
    "view-stok": "Data Stok & Inventaris",
    "view-grafik": "Grafik Pemasukan",
    "view-voucher": "Voucher Diskon",
    "view-pengaturan": "Pengaturan",
  };
  const topTitle = document.getElementById("topbar-view-title");
  if (topTitle && viewTitles[viewId]) {
    topTitle.textContent = viewTitles[viewId];
  }

  // Perbarui penanda aktif di sidebar
  document.querySelectorAll(".sidebar-item").forEach((btn) => {
    const isCurrent = btn.getAttribute("data-target") === viewId;
    const label = btn.querySelector(".menu-label");
    if (label) {
      if (isCurrent) {
        label.classList.add("font-bold", "underline", "underline-offset-4");
      } else {
        label.classList.remove("font-bold", "underline", "underline-offset-4");
      }
    }
  });

  // Di mobile, otomatis tutup drawer menu setelah memilih
  if (window.innerWidth < 768) {
    toggleSidebar(false);
  }

  // Muat data spesifik tampilan
  if (viewId === "view-kasir") {
    loadProducts();
  } else if (viewId === "view-home") {
    loadUsers();
  } else if (viewId === "view-stok") {
    loadInventoryTable();
  } else if (viewId === "view-grafik") {
    loadRevenueGraph();
  } else if (viewId === "view-voucher") {
    loadVouchers();
  }
}

// ==========================================
// 3. MENU / KASIR & ORDER (Halaman 2 PDF)
// ==========================================

function getProductIllustration(name, img) {
  const n = (name || "").toLowerCase();
  // Ilustrasi Pisang persis Halaman 2 PDF
  if (n.includes("pisang") || img === "banana") {
    return `
      <svg class="w-20 h-20 mx-auto" viewBox="0 0 100 100" fill="none">
        <!-- Pisang Kuning Lengkung dengan Ujung Gelap Sesuai Halaman 2 -->
        <path d="M22 68 C 15 45, 45 20, 80 25 C 75 35, 50 48, 36 78 C 30 76, 25 72, 22 68 Z" fill="#FACC15" stroke="#000000" stroke-width="1.5" />
        <path d="M22 68 C 20 66, 18 69, 17 72 C 19 75, 23 75, 25 73 C 24 71, 23 69, 22 68 Z" fill="#451A03" />
        <path d="M79 24 C 83 23, 86 26, 85 29 C 83 29, 81 27, 79 24 Z" fill="#451A03" />
      </svg>
    `;
  }
  if (n.includes("indomi") || n.includes("mie") || img === "noodle") {
    return `
      <svg class="w-16 h-16 mx-auto text-amber-500" viewBox="0 0 24 24" fill="currentColor">
        <path d="M4 19h16v-2H4v2zm18-6H2V9h20v4zM6 7h12V5H6v2zm-4 4h20v2H2v-2z" opacity="0.3"/>
        <path d="M19 10H5a3 3 0 00-3 3v2a4 4 0 004 4h12a4 4 0 004-4v-2a3 3 0 00-3-3zm-1 6H6v-3h12v3z"/>
      </svg>
    `;
  }
  if (n.includes("tea") || n.includes("teh") || img === "tea") {
    return `
      <svg class="w-16 h-16 mx-auto text-orange-500" viewBox="0 0 24 24" fill="currentColor">
        <path d="M5 4h14v2H5V4zm2 4h10v12a2 2 0 01-2 2H9a2 2 0 01-2-2V8zm3 3v6h4v-6h-4z"/>
      </svg>
    `;
  }
  if (n.includes("minyak") || img === "oil") {
    return `
      <svg class="w-16 h-16 mx-auto text-yellow-600" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2a4 4 0 00-4 4v1H6a2 2 0 00-2 2v11a2 2 0 002 2h12a2 2 0 002-2V9a2 2 0 00-2-2h-2V6a4 4 0 00-4-4zm-2 5V6a2 2 0 114 0v1h-4zm2 4a3 3 0 013 3c0 2-3 5-3 5s-3-3-3-5a3 3 0 013-3z"/>
      </svg>
    `;
  }
  // Generic product icon
  return `
    <svg class="w-16 h-16 mx-auto text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  `;
}

async function loadProducts() {
  const searchInput = document.getElementById("search-product");
  const searchQuery = searchInput ? searchInput.value.trim() : "";

  try {
    const products = await api.getProducts({ search: searchQuery });
    state.products = products;
    renderProductGrid(products);
  } catch (err) {
    showToast(`Gagal memuat produk: ${err.message}`, "error");
  }
}

function renderProductGrid(products) {
  const grid = document.getElementById("product-grid");
  if (!grid) return;

  if (products.length === 0) {
    grid.innerHTML = `<div class="col-span-3 text-center py-12 text-gray-400 font-serif-pos">Tidak ada produk ditemukan.</div>`;
    return;
  }

  grid.innerHTML = products
    .map((prod) => {
      const cartItem = state.cart.get(prod.id);
      const currentQty = cartItem ? cartItem.quantity : 0;

      return `
        <div class="border-2 border-gray-300 dark:border-gray-700 rounded-2xl p-4 flex flex-col justify-between items-center bg-white dark:bg-gray-900 shadow-sm hover:border-black dark:hover:border-white transition-all">
          
      

          <!-- Nama Produk Sesuai Halaman 2 (pisang) -->
          <div class="font-serif-pos text-base md:text-lg font-normal lowercase text-center truncate w-full mt-1">
            ${prod.name}
          </div>

          <!-- Harga Produk Sesuai Halaman 2 (Rp. 100) -->
          <div class="font-serif-pos text-sm font-semibold text-center text-gray-800 dark:text-gray-200">
            Rp. ${prod.price.toLocaleString("id-ID")}
          </div>

          <!-- Badge Kapsul Stok Sesuai Halaman 2 ("100 pcs") -->
          <div class="my-2 border border-black dark:border-gray-400 rounded-full px-3 py-0.5 text-xs font-serif-pos">
            ${prod.stock} ${prod.unit || "pcs"}
          </div>

          <!-- Stepper Kuantitas [-] [qty] [+] Sesuai Halaman 2 -->
          <div class="flex items-center justify-between border-2 border-black dark:border-gray-400 rounded-full px-3 py-1 w-full max-w-[120px] font-serif-pos text-sm mt-1">
            <button 
              type="button" 
              onclick="decrementProductQuantity(${prod.id})" 
              class="hover:opacity-75 font-bold px-1 select-none">
              -
            </button>
            <span class="font-bold select-none">${currentQty}</span>
            <button 
              type="button" 
              onclick="incrementProductQuantity(${prod.id})" 
              class="hover:opacity-75 font-bold px-1 select-none">
              +
            </button>
          </div>

        </div>
      `;
    })
    .join("");
}

function incrementProductQuantity(productId) {
  const prod = state.products.find((p) => p.id === productId);
  if (!prod) return;

  const current = state.cart.get(productId);
  const currentQty = current ? current.quantity : 0;

  if (currentQty >= prod.stock) {
    showToast(`Stok maksimal untuk '${prod.name}' adalah ${prod.stock}`, "error");
    return;
  }

  state.cart.set(productId, {
    product: prod,
    quantity: currentQty + 1,
  });

  renderProductGrid(state.products);
  renderCart();
}

function decrementProductQuantity(productId) {
  const current = state.cart.get(productId);
  if (!current) return;

  if (current.quantity <= 1) {
    state.cart.delete(productId);
  } else {
    current.quantity -= 1;
    state.cart.set(productId, current);
  }

  renderProductGrid(state.products);
  renderCart();
}

function removeCartItem(productId) {
  state.cart.delete(productId);
  renderProductGrid(state.products);
  renderCart();
}

function calculateCartTotals() {
  let subtotal = 0;
  let totalQty = 0;

  for (const item of state.cart.values()) {
    subtotal += item.product.price * item.quantity;
    totalQty += item.quantity;
  }

  let discountAmount = 0;
  if (state.appliedVoucher) {
    if (state.appliedVoucher.discount_type === "PERCENT") {
      discountAmount = Math.round((subtotal * state.appliedVoucher.discount_value) / 100);
    } else {
      discountAmount = state.appliedVoucher.discount_value;
    }
    if (discountAmount > subtotal) discountAmount = subtotal;
  }

  const finalTotal = Math.max(0, subtotal - discountAmount);

  return {
    subtotal,
    discountAmount,
    finalTotal,
    totalQty,
  };
}

function renderCart() {
  const cartList = document.getElementById("cart-items-list");
  const totalQtyEl = document.getElementById("cart-total-qty");
  const finalTotalEl = document.getElementById("cart-final-total");
  const changeEl = document.getElementById("cash-change-display");
  const paidInput = document.getElementById("input-paid-amount");

  const { subtotal, discountAmount, finalTotal, totalQty } = calculateCartTotals();

  if (totalQtyEl) totalQtyEl.textContent = totalQty;
  if (finalTotalEl) finalTotalEl.textContent = formatRupiah(finalTotal);

  // Render Itemized Cart Sesuai Halaman 2:
  // "1. indomi goot / 1 lusin -> Rp 100"
  if (cartList) {
    if (state.cart.size === 0) {
      cartList.innerHTML = `<div class="text-center py-6 text-gray-400 text-sm">Keranjang kosong. Pilih barang di sebelah kiri.</div>`;
    } else {
      let index = 1;
      let html = "";
      for (const [id, item] of state.cart.entries()) {
        const itemSubtotal = item.product.price * item.quantity;
        html += `
          <div class="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-1.5">
            <div class="flex-1 pr-2">
              <span class="font-bold">${index}. ${item.product.name}</span>
              <span class="text-xs text-gray-500 ml-1">/ ${item.quantity} ${item.product.unit || "pcs"}</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="font-semibold">${formatRupiah(itemSubtotal)}</span>
              <button onclick="removeCartItem(${id})" class="text-red-500 hover:text-red-700 text-xs px-1">&times;</button>
            </div>
          </div>
        `;
        index++;
      }
      cartList.innerHTML = html;
    }
  }

  // Hitung kembali tunai
  if (paidInput && changeEl) {
    const paid = Number(paidInput.value) || 0;
    const change = Math.max(0, paid - finalTotal);
    changeEl.textContent = formatRupiah(change);
  }
}

function initCartEvents() {
  // Search filter
  const searchInput = document.getElementById("search-product");
  if (searchInput) {
    let debounceTimer;
    searchInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        loadProducts();
      }, 250);
    });
  }

  // Toggle Metode Pembayaran: [QRIS] vs [CASH] Sesuai Halaman 2
  const btnQris = document.getElementById("btn-pay-qris");
  const btnCash = document.getElementById("btn-pay-cash");
  const cashFields = document.getElementById("cash-payment-fields");

  if (btnQris && btnCash) {
    btnQris.addEventListener("click", () => {
      state.paymentMethod = "QRIS";
      btnQris.className = "px-4 py-1.5 border-2 border-black dark:border-white font-serif-pos text-sm font-bold bg-black text-white dark:bg-white dark:text-black rounded transition-colors";
      btnCash.className = "px-4 py-1.5 border border-gray-400 dark:border-gray-600 font-serif-pos text-sm font-semibold rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors";
      if (cashFields) cashFields.classList.add("hidden");
    });

    btnCash.addEventListener("click", () => {
      state.paymentMethod = "CASH";
      btnCash.className = "px-4 py-1.5 border-2 border-black dark:border-white font-serif-pos text-sm font-bold bg-black text-white dark:bg-white dark:text-black rounded transition-colors";
      btnQris.className = "px-4 py-1.5 border border-gray-400 dark:border-gray-600 font-serif-pos text-sm font-semibold rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors";
      if (cashFields) cashFields.classList.remove("hidden");
    });
  }

  // Input bayar tunai
  const paidInput = document.getElementById("input-paid-amount");
  if (paidInput) {
    paidInput.addEventListener("input", () => {
      const { finalTotal } = calculateCartTotals();
      const paid = Number(paidInput.value) || 0;
      const change = Math.max(0, paid - finalTotal);
      const changeEl = document.getElementById("cash-change-display");
      if (changeEl) changeEl.textContent = formatRupiah(change);
    });
  }

  // Terapkan Voucher
  const btnVoucher = document.getElementById("btn-apply-voucher");
  const voucherInput = document.getElementById("input-voucher-code");
  const voucherStatus = document.getElementById("voucher-status-msg");

  if (btnVoucher && voucherInput) {
    btnVoucher.addEventListener("click", async () => {
      const code = voucherInput.value.trim();
      if (!code) {
        state.appliedVoucher = null;
        if (voucherStatus) voucherStatus.textContent = "";
        renderCart();
        return;
      }

      const { subtotal } = calculateCartTotals();
      if (subtotal === 0) {
        showToast("Pilih produk terlebih dahulu sebelum menerapkan voucher", "error");
        return;
      }

      try {
        const res = await api.validateVoucher({ code, subtotal });
        state.appliedVoucher = {
          code: res.code,
          discount_type: res.discountType,
          discount_value: res.discountValue,
        };

        if (voucherStatus) {
          voucherStatus.className = "text-xs font-serif-pos text-green-600 mt-1";
          voucherStatus.textContent = `Voucher ${res.code} aktif! Diskon: ${formatRupiah(res.discountAmount)}`;
        }
        showToast(`Voucher '${res.code}' berhasil diterapkan!`, "success");
        renderCart();
      } catch (err) {
        state.appliedVoucher = null;
        if (voucherStatus) {
          voucherStatus.className = "text-xs font-serif-pos text-red-600 mt-1";
          voucherStatus.textContent = err.message;
        }
        renderCart();
      }
    });
  }

  // Tombol [PAYMENT] Sesuai Halaman 2
  const btnPayment = document.getElementById("btn-trigger-payment");
  if (btnPayment) {
    btnPayment.addEventListener("click", () => {
      processPaymentTrigger();
    });
  }
}

async function processPaymentTrigger() {
  if (state.cart.size === 0) {
    showToast("Keranjang belanja masih kosong!", "error");
    return;
  }

  const { finalTotal } = calculateCartTotals();

  if (state.paymentMethod === "QRIS") {
    // Tampilkan modal QRIS
    const qrisAmount = document.getElementById("qris-amount-display");
    if (qrisAmount) qrisAmount.textContent = formatRupiah(finalTotal);
    openModal("modal-qris");
  } else {
    // CASH
    const paidInput = document.getElementById("input-paid-amount");
    const paidAmount = Number(paidInput?.value) || 0;

    if (paidAmount < finalTotal) {
      showToast(`Jumlah uang tunai kurang! Total harus dibayar: ${formatRupiah(finalTotal)}`, "error");
      paidInput?.focus();
      return;
    }

    await executeCheckout(paidAmount, "CASH");
  }
}

async function confirmQrisPayment() {
  const { finalTotal } = calculateCartTotals();
  closeModal("modal-qris");
  await executeCheckout(finalTotal, "QRIS");
}

async function executeCheckout(paidAmount, paymentMethod) {
  const items = [];
  for (const [productId, item] of state.cart.entries()) {
    items.push({
      productId,
      quantity: item.quantity,
    });
  }

  try {
    const cashierName = state.user ? `${state.user.username}(kasir)` : "caitly(kasir)";
    const receipt = await api.checkout({
      items,
      paidAmount,
      paymentMethod,
      voucherCode: state.appliedVoucher ? state.appliedVoucher.code : null,
      customerName: "qina (pelanggan)",
      cashierName,
    });

    // Reset keranjang & input
    state.cart.clear();
    state.appliedVoucher = null;
    const vInput = document.getElementById("input-voucher-code");
    const vStatus = document.getElementById("voucher-status-msg");
    const pInput = document.getElementById("input-paid-amount");
    if (vInput) vInput.value = "";
    if (vStatus) vStatus.textContent = "";
    if (pInput) pInput.value = "";

    renderProductGrid(state.products);
    renderCart();
    loadProducts(); // Refresh stok

    // Tampilkan struk sesuai Halaman 5
    openReceiptModal(receipt);
    showToast("Transaksi berhasil disimpan!", "success");
  } catch (err) {
    showToast(`Gagal memproses transaksi: ${err.message}`, "error");
  }
}

// ==========================================
// 4. STRUK / RECEIPT MODAL (Halaman 5 PDF)
// ==========================================

function openReceiptModal(receipt) {
  state.currentReceipt = receipt;

  // Metadata Struk Sesuai Halaman 5:
  // "05/01/09", "12:21:59", "caitly(kasir)", "qina (pelanggan)", "No 0-6 (antrean/urutan)"
  document.getElementById("receipt-store-name").textContent = receipt.storeName || "nama toko";
  document.getElementById("receipt-store-address").textContent = receipt.storeAddress || "alamat toko";
  document.getElementById("receipt-store-phone").textContent = receipt.storePhone || "no telp +62012345678910";

  document.getElementById("receipt-date").textContent = receipt.formattedDate || "05/01/09";
  document.getElementById("receipt-time").textContent = receipt.formattedTime || "12:21:59";
  document.getElementById("receipt-cashier").textContent = receipt.cashierName || "caitly(kasir)";
  document.getElementById("receipt-customer").textContent = receipt.customerName || "qina (pelanggan)";
  document.getElementById("receipt-queue").textContent = receipt.queueNumber || "No 0-6 (antrean/urutan)";

  // Itemized List Sesuai Halaman 5:
  // e.g. "1. indomie rebus", "1x lusin x 36.000", "RP. 36.000"
  const itemsContainer = document.getElementById("receipt-items-container");
  itemsContainer.innerHTML = receipt.items
    .map(
      (item, idx) => `
      <div class="flex justify-between items-start font-sans">
        <div class="flex-1 pr-2">
          <div class="font-bold text-sm">1. ${item.name}</div>
          <div class="text-[11px] text-gray-600">${item.quantity}x ${item.unit || "pcs"} x ${item.price.toLocaleString("id-ID")}</div>
        </div>
        <div class="font-bold text-sm whitespace-nowrap">
          RP. ${item.subtotal.toLocaleString("id-ID")}
        </div>
      </div>
    `
    )
    .join("");

  // Totals Breakdown Sesuai Halaman 5:
  // QTY: 3, sub total Rp.80.000, diskon: 10 % Rp.8.000, total Rp 72.000, bayar Rp.100.000, kembali Rp.28.000
  document.getElementById("receipt-qty").textContent = receipt.totalQty || receipt.items.length;
  document.getElementById("receipt-subtotal").textContent = `Rp.${receipt.subtotal.toLocaleString("id-ID")}`;

  const discountRow = document.getElementById("receipt-discount-row");
  if (receipt.discountAmount > 0) {
    discountRow.classList.remove("hidden");
    document.getElementById("receipt-discount-pct").textContent = `${receipt.discountPercent} %`;
    document.getElementById("receipt-discount-amt").textContent = `Rp.${receipt.discountAmount.toLocaleString("id-ID")}`;
  } else {
    discountRow.classList.add("hidden");
  }

  document.getElementById("receipt-total").textContent = `Rp ${receipt.total.toLocaleString("id-ID")}`;
  document.getElementById("receipt-payment-label").textContent =
    receipt.paymentMethod === "QRIS" ? "bayar (qris)" : "bayar (cash)";
  document.getElementById("receipt-paid").textContent = `Rp.${receipt.paidAmount.toLocaleString("id-ID")}`;
  document.getElementById("receipt-change").textContent = `Rp.${receipt.change.toLocaleString("id-ID")}`;

  document.getElementById("receipt-modal").classList.remove("hidden");
}

function closeReceiptModal() {
  document.getElementById("receipt-modal").classList.add("hidden");
}

// ==========================================
// 5. GRAFIK PEMASUKAN (Halaman 3 PDF)
// ==========================================

async function loadRevenueGraph() {
  try {
    const summary = await api.getSummaryReport();
    const dailyPoints = await api.getDailyReport(7);

    // Isi Nilai Total Pemasukan Sesuai Halaman 3
    const incomeValueEl = document.getElementById("graph-total-income-value");
    if (incomeValueEl) {
      incomeValueEl.textContent = formatRupiah(summary.totalIncome);
    }

    // Statistik Tambahan
    const sTodayInc = document.getElementById("stat-today-income");
    const sTodayTx = document.getElementById("stat-today-tx");
    const sProfit = document.getElementById("stat-total-profit");
    const sTotalTx = document.getElementById("stat-total-tx");

    if (sTodayInc) sTodayInc.textContent = formatRupiah(summary.todayIncome);
    if (sTodayTx) sTodayTx.textContent = summary.todayTransactions;
    if (sProfit) sProfit.textContent = formatRupiah(summary.totalProfit);
    if (sTotalTx) sTotalTx.textContent = summary.totalTransactions;

    // Render Kurva Grafik SVG Garis Ganda Sesuai Halaman 3 (Merah & Biru)
    renderSvgLineChart(dailyPoints);
  } catch (err) {
    showToast(`Gagal memuat grafik pemasukan: ${err.message}`, "error");
  }
}

function renderSvgLineChart(points) {
  const svg = document.getElementById("revenue-chart-svg");
  if (!svg || points.length === 0) return;

  const width = 800;
  const height = 350;
  const paddingX = 60;
  const paddingTop = 40;
  const paddingBottom = 50;

  const chartW = width - paddingX * 2;
  const chartH = height - paddingTop - paddingBottom;

  // Tentukan nilai maksimum untuk penskalaan sumbu Y
  const maxVal = Math.max(
    ...points.map((p) => Math.max(p.totalIncome, p.totalCost)),
    100000 // Nilai minimum agar grafik proporsional
  );

  // Fungsi koordinat titik
  const getX = (index) => paddingX + (index / (points.length - 1)) * chartW;
  const getY = (val) => paddingTop + chartH - (val / maxVal) * chartH;

  // Buat titik koordinat kurva
  const incomeCoords = points.map((p, idx) => ({ x: getX(idx), y: getY(p.totalIncome), val: p.totalIncome, date: p.date }));
  const costCoords = points.map((p, idx) => ({ x: getX(idx), y: getY(p.totalCost), val: p.totalCost, date: p.date }));

  // Helper Smooth Bezier Path Generator
  const createSmoothPath = (coords) => {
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

  // Gambar Garis Horizontal Latar Belakang (Gridlines)
  let gridLines = "";
  for (let i = 0; i <= 4; i++) {
    const y = paddingTop + (chartH / 4) * i;
    const valLabel = Math.round(maxVal - (maxVal / 4) * i);
    gridLines += `
      <line x1="${paddingX}" y1="${y}" x2="${width - paddingX}" y2="${y}" stroke="#e5e7eb" stroke-dasharray="4" />
      <text x="${paddingX - 10}" y="${y + 4}" fill="#9ca3af" font-size="11" text-anchor="end" font-family="monospace">
        ${(valLabel / 1000).toFixed(0)}k
      </text>
    `;
  }

  // Label Tanggal Sumbu X
  let xLabels = "";
  points.forEach((p, idx) => {
    const x = getX(idx);
    const dateShort = p.date.slice(5); // MM-DD
    xLabels += `
      <text x="${x}" y="${height - 20}" fill="#6b7280" font-size="11" text-anchor="middle" font-family="sans-serif">
        ${dateShort}
      </text>
      <circle cx="${x}" cy="${height - 45}" r="3" fill="#cbd5e1" />
    `;
  });

  // Render SVG InnerHTML
  svg.innerHTML = `
    <!-- Gridlines & Skala -->
    ${gridLines}
    ${xLabels}

    <!-- Garis Biru (Modal / Biaya) Sesuai Halaman 3 -->
    <path d="${costPath}" class="chart-line-cost" />
    ${costCoords.map((c) => `<circle cx="${c.x}" cy="${c.y}" r="4" fill="#0078d7" stroke="#ffffff" stroke-width="2" />`).join("")}

    <!-- Garis Merah Tebal (Pemasukan) Sesuai Halaman 3 -->
    <path d="${incomePath}" class="chart-line-income" />
    ${incomeCoords.map((c) => `<circle cx="${c.x}" cy="${c.y}" r="5" fill="#e61c1c" stroke="#ffffff" stroke-width="2" />`).join("")}
  `;
}

// ==========================================
// 6. DATA STOK & MODAL (Halaman 4 PDF)
// ==========================================

let inventoryFilterKeyword = "";

async function loadInventoryTable() {
  try {
    const products = await api.getProducts();
    state.products = products;

    const countEl = document.getElementById("inventory-total-count");
    if (countEl) countEl.textContent = products.length;

    renderInventoryRows();
  } catch (err) {
    showToast(`Gagal memuat inventaris: ${err.message}`, "error");
  }
}

function filterInventoryTable() {
  const input = document.getElementById("inventory-search-input");
  inventoryFilterKeyword = (input?.value || "").toLowerCase().trim();
  renderInventoryRows();
}

function renderInventoryRows() {
  const tbody = document.getElementById("inventory-table-body");
  if (!tbody) return;

  let list = state.products || [];
  if (inventoryFilterKeyword) {
    list = list.filter((p) => {
      const name = (p.name || "").toLowerCase();
      const cat = (p.category_name || "").toLowerCase();
      const unit = (p.unit || "").toLowerCase();
      return (
        name.includes(inventoryFilterKeyword) ||
        cat.includes(inventoryFilterKeyword) ||
        unit.includes(inventoryFilterKeyword)
      );
    });
  }

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="text-center py-8 text-gray-400">Tidak ada produk yang sesuai.</td></tr>`;
    return;
  }

  tbody.innerHTML = list
    .map((p, idx) => {
      const cost = p.cost_price || 0;
      const profit = Math.max(0, p.price - cost);
      const marginPct = p.price > 0 ? Math.round((profit / p.price) * 100) : 0;

      return `
      <tr class="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
        <td class="py-3 px-3 text-center text-gray-400 font-mono text-xs">${idx + 1}</td>
        <td class="py-3 px-3 font-semibold text-black dark:text-white">${p.name}</td>
        <td class="py-3 px-3 text-xs text-gray-500">${p.category_name || "Makanan"}</td>
        <td class="py-3 px-3 text-right font-mono text-xs">Rp ${cost.toLocaleString("id-ID")}</td>
        <td class="py-3 px-3 text-right font-bold font-mono">Rp ${p.price.toLocaleString("id-ID")}</td>
        <td class="py-3 px-3 text-right text-xs">
          <span class="font-mono font-bold ${profit > 0 ? 'text-emerald-600' : 'text-gray-400'}">
            +Rp ${profit.toLocaleString("id-ID")}
          </span>
          <span class="text-[10px] text-gray-400 block">(${marginPct}%)</span>
        </td>
        <td class="py-3 px-3 text-center">
          <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${
            p.stock <= 5 
              ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" 
              : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
          }">
            ${p.stock}
          </span>
        </td>
        <td class="py-3 px-3 text-center text-xs text-gray-500">${p.unit || "pcs"}</td>
        <td class="py-3 px-3 text-center">
          <div class="flex items-center justify-center gap-1.5">
            <!-- Icon Pensil untuk Edit Data & Stok -->
            <button 
              type="button" 
              onclick="openProductEditModal(${p.id})" 
              class="p-1.5 px-2.5 rounded-lg border border-gray-300 dark:border-gray-600 hover:border-black dark:hover:border-white hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-bold flex items-center gap-1 transition-all shadow-sm" 
              title="Edit Data Produk (Nama, Harga, Stok)">
              <span>✏️</span>
              <span>Edit</span>
            </button>
            <!-- Tombol Cepat Hapus -->
            <button 
              type="button" 
              onclick="deleteProductById(${p.id}, '${p.name.replace(/'/g, "\\'")}')" 
              class="p-1.5 px-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 text-xs font-bold transition-all" 
              title="Hapus Produk">
              <span>🗑️</span>
            </button>
          </div>
        </td>
      </tr>
    `;
    })
    .join("");
}

// ==========================================
// MODAL PENCIL: QUICK EDIT & HAPUS PRODUK
// ==========================================

function openProductEditModal(productId) {
  const prod = state.products.find((p) => p.id === productId);
  if (!prod) return;

  document.getElementById("quick-edit-id").value = prod.id;
  document.getElementById("quick-edit-name").value = prod.name;
  document.getElementById("quick-edit-category").value = prod.category_name || "Makanan";
  document.getElementById("quick-edit-unit").value = prod.unit || "pcs";
  document.getElementById("quick-edit-cost").value = prod.cost_price || 0;
  document.getElementById("quick-edit-price").value = prod.price;
  document.getElementById("quick-edit-stock").value = prod.stock;

  const unitLabel = document.getElementById("quick-edit-stock-unit-label");
  if (unitLabel) unitLabel.textContent = prod.unit || "pcs";

  updateQuickEditMarginPreview();
  openModal("modal-quick-edit-product");
}

function updateQuickEditMarginPreview() {
  const cost = Number(document.getElementById("quick-edit-cost")?.value) || 0;
  const price = Number(document.getElementById("quick-edit-price")?.value) || 0;
  const preview = document.getElementById("quick-edit-margin-preview");
  if (!preview) return;

  const profit = price - cost;
  const marginPct = price > 0 ? Math.round((profit / price) * 100) : 0;

  if (profit >= 0) {
    preview.className = "font-bold text-sm text-emerald-600 font-mono";
    preview.textContent = `Untung Rp ${profit.toLocaleString("id-ID")} (${marginPct}%)`;
  } else {
    preview.className = "font-bold text-sm text-red-600 font-mono";
    preview.textContent = `Rugi Rp ${Math.abs(profit).toLocaleString("id-ID")} (${marginPct}%)`;
  }
}

async function submitQuickEditProduct(event) {
  event.preventDefault();
  const id = Number(document.getElementById("quick-edit-id").value);
  const name = document.getElementById("quick-edit-name").value.trim();
  const unit = document.getElementById("quick-edit-unit").value.trim() || "pcs";
  const costPrice = Number(document.getElementById("quick-edit-cost").value) || 0;
  const price = Number(document.getElementById("quick-edit-price").value) || 0;
  const stock = Number(document.getElementById("quick-edit-stock").value) || 0;

  try {
    await api.updateProduct(id, { name, unit, costPrice, price, stock });
    showToast(`Produk '${name}' berhasil diperbarui!`, "success");
    closeModal("modal-quick-edit-product");
    loadInventoryTable();
    loadProducts(); // update katalog kasir
  } catch (err) {
    showToast(`Gagal update produk: ${err.message}`, "error");
  }
}

async function deleteCurrentQuickEditProduct() {
  const id = Number(document.getElementById("quick-edit-id").value);
  const name = document.getElementById("quick-edit-name").value.trim();

  if (!id) return;
  if (!confirm(`Yakin ingin menghapus produk '${name}' dari sistem?`)) return;

  try {
    await api.deleteProduct(id);
    showToast(`Produk '${name}' berhasil dihapus!`, "success");
    closeModal("modal-quick-edit-product");
    loadInventoryTable();
    loadProducts();
  } catch (err) {
    showToast(`Gagal menghapus produk: ${err.message}`, "error");
  }
}

// ==========================================
// IMPORT & TEMPLATE EXCEL (XLSX)
// ==========================================

async function handleExcelProductImport(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  if (typeof XLSX === "undefined") {
    showToast("Library SheetJS (XLSX) belum siap!", "error");
    return;
  }

  showToast(`Membaca file '${file.name}'...`, "info");

  try {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

    if (!rawRows || rawRows.length === 0) {
      showToast("File Excel kosong atau tidak memiliki data baris!", "error");
      event.target.value = "";
      return;
    }

    let createdCount = 0;
    let updatedCount = 0;

    for (const row of rawRows) {
      const normalized = {};
      for (const [k, v] of Object.entries(row)) {
        normalized[k.trim().toLowerCase()] = v;
      }

      const name = (
        normalized["nama"] ||
        normalized["nama barang"] ||
        normalized["nama produk"] ||
        normalized["name"] ||
        normalized["item"] ||
        ""
      ).toString().trim();

      if (!name) continue;

      const price = Number(
        normalized["harga jual"] ||
        normalized["harga"] ||
        normalized["price"] ||
        0
      );

      const costPrice = Number(
        normalized["harga modal"] ||
        normalized["modal"] ||
        normalized["cost"] ||
        normalized["cost price"] ||
        normalized["hpp"] ||
        0
      );

      const stock = Number(
        normalized["stok"] ||
        normalized["stock"] ||
        normalized["qty"] ||
        normalized["jumlah"] ||
        0
      );

      const unit = (
        normalized["satuan"] ||
        normalized["unit"] ||
        "pcs"
      ).toString().trim();

      const existing = (state.products || []).find(
        (p) => p.name.toLowerCase() === name.toLowerCase()
      );

      if (existing) {
        await api.updateProduct(existing.id, {
          name,
          price: isNaN(price) ? existing.price : price,
          costPrice: isNaN(costPrice) ? existing.cost_price : costPrice,
          stock: isNaN(stock) ? existing.stock : stock,
          unit: unit || existing.unit,
        });
        updatedCount++;
      } else {
        await api.createProduct({
          name,
          price: isNaN(price) ? 0 : price,
          costPrice: isNaN(costPrice) ? 0 : costPrice,
          stock: isNaN(stock) ? 0 : stock,
          unit: unit || "pcs",
        });
        createdCount++;
      }
    }

    showToast(`Sukses import Excel: ${createdCount} produk baru dibuat, ${updatedCount} produk diperbarui`, "success");
    loadInventoryTable();
    loadProducts();
  } catch (err) {
    console.error("Gagal import Excel:", err);
    showToast(`Gagal memproses file Excel: ${err.message}`, "error");
  } finally {
    event.target.value = "";
  }
}

function downloadExcelProductTemplate() {
  if (typeof XLSX === "undefined") {
    showToast("Library SheetJS belum siap!", "error");
    return;
  }

  const templateData = [
    {
      "Nama Barang": "Mie Gacoan Level 3",
      "Kategori": "Makanan",
      "Harga Modal": 7000,
      "Harga Jual": 12000,
      "Stok": 50,
      "Satuan": "porsi"
    },
    {
      "Nama Barang": "Udang Keju Crispy",
      "Kategori": "Snack",
      "Harga Modal": 6000,
      "Harga Jual": 11000,
      "Stok": 40,
      "Satuan": "porsi"
    },
    {
      "Nama Barang": "Es Gobak Sodor",
      "Kategori": "Minuman",
      "Harga Modal": 3500,
      "Harga Jual": 9000,
      "Stok": 75,
      "Satuan": "gelas"
    }
  ];

  const ws = XLSX.utils.json_to_sheet(templateData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Daftar_Produk");
  XLSX.writeFile(wb, "Template_Import_Produk_GESERIN.xlsx");
  showToast("Template Excel berhasil diunduh!", "success");
}

function openModalCreateProduct() {
  openModal("modal-create-product");
}

function initStockForms() {
  // Form Penambahan Stok
  const formRestock = document.getElementById("form-restock");
  if (formRestock) {
    formRestock.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = Number(document.getElementById("restock-product-id").value);
      const additionalStock = Number(document.getElementById("restock-qty").value);

      try {
        await api.adjustStock(id, { additionalStock });
        showToast("Stok berhasil ditambahkan!", "success");
        closeModal("modal-restock");
        loadInventoryTable();
        loadProducts();
      } catch (err) {
        showToast(`Gagal menambah stok: ${err.message}`, "error");
      }
    });
  }

  // Form Edit Nama Barang
  const formEditProd = document.getElementById("form-edit-product");
  if (formEditProd) {
    formEditProd.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = Number(document.getElementById("edit-prod-select").value);
      const name = document.getElementById("edit-prod-name").value.trim();
      const unit = document.getElementById("edit-prod-unit").value.trim();
      const price = Number(document.getElementById("edit-prod-price").value);

      try {
        await api.updateProduct(id, { name, unit, price });
        showToast("Data barang berhasil diperbarui!", "success");
        closeModal("modal-edit-product");
        loadInventoryTable();
        loadProducts();
      } catch (err) {
        showToast(`Gagal update barang: ${err.message}`, "error");
      }
    });
  }

  // Form Pengaturan Harga Modal
  const formPrice = document.getElementById("form-price-setting");
  if (formPrice) {
    formPrice.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = Number(document.getElementById("price-prod-select").value);
      const costPrice = Number(document.getElementById("price-cost-price").value);
      const price = Number(document.getElementById("price-selling-price").value);

      try {
        await api.updateProduct(id, { costPrice, price });
        showToast("Penyesuaian harga jual & harga modal berhasil disimpan!", "success");
        closeModal("modal-price-setting");
        loadInventoryTable();
        loadProducts();
      } catch (err) {
        showToast(`Gagal mengatur harga: ${err.message}`, "error");
      }
    });
  }

  // Form Tambah Produk Baru
  const formCreateProd = document.getElementById("form-create-product");
  if (formCreateProd) {
    formCreateProd.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("new-prod-name").value.trim();
      const costPrice = Number(document.getElementById("new-prod-cost").value);
      const price = Number(document.getElementById("new-prod-price").value);
      const stock = Number(document.getElementById("new-prod-stock").value);
      const unit = document.getElementById("new-prod-unit").value.trim() || "pcs";

      try {
        await api.createProduct({ name, costPrice, price, stock, unit });
        showToast(`Produk '${name}' berhasil dibuat!`, "success");
        closeModal("modal-create-product");
        formCreateProd.reset();
        loadInventoryTable();
        loadProducts();
      } catch (err) {
        showToast(`Gagal membuat produk: ${err.message}`, "error");
      }
    });
  }
}

async function deleteProductById(id, name) {
  if (!confirm(`Apakah Anda yakin ingin menghapus produk '${name}'?`)) return;
  try {
    await api.deleteProduct(id);
    showToast(`Produk '${name}' berhasil dihapus`, "success");
    loadInventoryTable();
    loadProducts();
  } catch (err) {
    showToast(`Gagal menghapus produk: ${err.message}`, "error");
  }
}

// ==========================================
// 7. VOUCHER ADMIN (Halaman 6 PDF)
// ==========================================

async function loadVouchers() {
  try {
    const vouchers = await api.getVouchers();
    const tbody = document.getElementById("voucher-table-body");
    if (!tbody) return;

    if (vouchers.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="3" class="py-8 text-center text-gray-400">Belum ada voucher terdaftar</td>
        </tr>
      `;
      return;
    }

    // Tabel Sesuai Halaman 6:
    // Kolom: Kode Voucer | Nominal Diskon | Stok Voucer
    tbody.innerHTML = vouchers
      .map((v) => {
        const nominalStr =
          v.discount_type === "PERCENT"
            ? `${v.discount_value}%`
            : formatRupiah(v.discount_value);

        return `
          <tr class="font-sans">
            <td class="py-3 px-4 border-r-2 border-black dark:border-gray-600 font-bold uppercase">${v.code}</td>
            <td class="py-3 px-4 border-r-2 border-black dark:border-gray-600">${nominalStr}</td>
            <td class="py-3 px-4 font-semibold flex items-center justify-center gap-4">
              <span>${v.stock}</span>
              ${
                state.user?.role === "admin"
                  ? `<button onclick="deleteVoucherById(${v.id}, '${v.code}')" class="text-xs text-red-600 hover:underline">Hapus</button>`
                  : ""
              }
            </td>
          </tr>
        `;
      })
      .join("");
  } catch (err) {
    showToast(`Gagal memuat voucher: ${err.message}`, "error");
  }
}

function initVoucherForm() {
  const form = document.getElementById("form-create-voucher");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = document.getElementById("voucher-input-code").value.trim();
    const discountType = document.getElementById("voucher-input-type").value;
    const discountValue = Number(document.getElementById("voucher-input-val").value);
    const stock = Number(document.getElementById("voucher-input-stock").value);

    try {
      await api.createVoucher({
        code,
        discountType,
        discountValue,
        stock,
        minPurchase: 0,
      });

      showToast(`Voucher '${code}' berhasil dibuat!`, "success");
      form.reset();
      loadVouchers();
    } catch (err) {
      showToast(`Gagal membuat voucher: ${err.message}`, "error");
    }
  });
}

async function deleteVoucherById(id, code) {
  if (!confirm(`Hapus voucher '${code}'?`)) return;
  try {
    await api.deleteVoucher(id);
    showToast(`Voucher '${code}' berhasil dihapus`, "success");
    loadVouchers();
  } catch (err) {
    showToast(`Gagal menghapus voucher: ${err.message}`, "error");
  }
}

// ==========================================
// 8. PENGGUNA KHUSUS ADMIN (Halaman 7 PDF)
// ==========================================

async function loadUsers() {
  const container = document.getElementById("add-user-container");
  const tbody = document.getElementById("user-table-body");
  if (!tbody) return;

  // Proteksi role pada antarmuka
  if (state.user?.role !== "admin") {
    if (container) container.classList.add("hidden");
    tbody.innerHTML = `
      <tr>
        <td colspan="4" class="py-8 text-center text-red-600 font-bold">
          Akses Terbatas: Halaman ini hanya dapat diakses oleh Administrator.
        </td>
      </tr>
    `;
    return;
  }

  if (container) container.classList.remove("hidden");

  try {
    const users = await api.getUsers();
    tbody.innerHTML = users
      .map(
        (u) => `
        <tr class="font-sans">
          <td class="py-3 px-4 border-r-2 border-black dark:border-gray-600 font-semibold text-left sm:text-center">${u.full_name}</td>
          <td class="py-3 px-4 border-r-2 border-black dark:border-gray-600">${u.username}</td>
          <td class="py-3 px-4 border-r-2 border-black dark:border-gray-600 font-mono tracking-wider">••••••••</td>
          <td class="py-3 px-4 flex items-center justify-center gap-3">
            <span class="uppercase font-bold text-xs px-2 py-0.5 rounded ${u.role === "admin" ? "bg-black text-white dark:bg-white dark:text-black" : "bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200"}">
              ${u.role}
            </span>
            ${
              u.id !== state.user?.id
                ? `<button onclick="deleteUserById(${u.id}, '${u.username}')" class="text-xs text-red-600 hover:underline">Hapus</button>`
                : ""
            }
          </td>
        </tr>
      `
      )
      .join("");
  } catch (err) {
    showToast(`Gagal memuat pengguna: ${err.message}`, "error");
  }
}

function initUserForm() {
  const form = document.getElementById("form-add-user");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fullName = document.getElementById("new-user-fullname").value.trim();
    const username = document.getElementById("new-user-username").value.trim();
    const password = document.getElementById("new-user-password").value;
    const role = document.getElementById("new-user-role").value;

    try {
      await api.createUser({ fullName, username, password, role });
      showToast(`Pengguna '${username}' berhasil ditambahkan!`, "success");
      form.reset();
      loadUsers();
    } catch (err) {
      showToast(`Gagal menambah pengguna: ${err.message}`, "error");
    }
  });
}

async function deleteUserById(id, username) {
  if (!confirm(`Hapus pengguna '${username}'?`)) return;
  try {
    await api.deleteUser(id);
    showToast(`Pengguna '${username}' berhasil dihapus`, "success");
    loadUsers();
  } catch (err) {
    showToast(`Gagal menghapus pengguna: ${err.message}`, "error");
  }
}

// ==========================================
// 9. PENGATURAN (Halaman 9 PDF)
// ==========================================

function initSettings() {
  // Theme saved in localStorage
  const savedTheme =
    localStorage.getItem("geserin_theme") ||
    localStorage.getItem("cuukimai_theme") ||
    "white";
  setTheme(savedTheme);

  // Language saved in localStorage
  const savedLang =
    localStorage.getItem("geserin_lang") ||
    localStorage.getItem("cuukimai_lang") ||
    "id";
  setLanguage(savedLang);
}

function toggleThemeSetting() {
  const newTheme = state.theme === "white" ? "black" : "white";
  setTheme(newTheme);
}

function setTheme(theme) {
  state.theme = theme;
  localStorage.setItem("geserin_theme", theme);

  const toggle = document.getElementById("toggle-theme");
  if (theme === "black") {
    document.body.classList.add("dark-mode", "dark");
    if (toggle) toggle.classList.remove("active"); // switch ke posisi kiri (black)
  } else {
    document.body.classList.remove("dark-mode", "dark");
    if (toggle) toggle.classList.add("active"); // switch ke posisi kanan (white)
  }
}

function toggleLanguageSetting() {
  const newLang = state.language === "id" ? "eng" : "id";
  setLanguage(newLang);
}

function setLanguage(lang) {
  state.language = lang;
  localStorage.setItem("geserin_lang", lang);

  const toggle = document.getElementById("toggle-language");
  if (lang === "eng") {
    if (toggle) toggle.classList.add("active"); // kanan (eng)
  } else {
    if (toggle) toggle.classList.remove("active"); // kiri (id)
  }

  // Terapkan kamus terjemahan ke teks elemen dengan data-i18n
  const dict = i18n[lang] || i18n.id;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) {
      el.textContent = dict[key];
    }
  });
}

// ==========================================
// 10. MODAL UTILITY
// ==========================================

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove("hidden");
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add("hidden");
}

// ==========================================
// 11. BOOTSTRAP APP
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
  initSettings();
  initAuth();
  initNavigation();
  initCartEvents();
  initStockForms();
  initVoucherForm();
  initUserForm();

  // Cek apakah ada token sesi yang masih valid
  const token = TokenStorage.get();
  if (token) {
    try {
      const res = await api.me();
      state.user = res.user;
      state.shift = res.shift || TokenStorage.getShift();
      switchToApp();
    } catch {
      TokenStorage.remove();
      switchToLogin();
    }
  } else {
    switchToLogin();
  }
});

// ==========================================
// 12. ANTREAN PESANAN PEMBELI (KASIR QUEUE)
// ==========================================

let activePendingOrders = [];
let currentPendingOrderId = null;
let knownKasirPendingIds = new Set();
let kasirPollingInterval = null;

function switchKasirSubTab(tab) {
  const directLayout = document.getElementById("kasir-direct-layout");
  const queueLayout = document.getElementById("kasir-queue-layout");
  const btnDirect = document.getElementById("btn-subtab-direct");
  const btnQueue = document.getElementById("btn-subtab-queue");

  if (tab === "queue") {
    directLayout?.classList.add("hidden");
    queueLayout?.classList.remove("hidden");
    btnQueue?.classList.add("bg-black", "text-white", "dark:bg-white", "dark:text-black", "shadow-sm");
    btnQueue?.classList.remove("border", "border-gray-300", "dark:border-gray-700");
    btnDirect?.classList.remove("bg-black", "text-white", "dark:bg-white", "dark:text-black", "shadow-sm");
    btnDirect?.classList.add("border", "border-gray-300", "dark:border-gray-700");
    loadPendingOrders();
  } else {
    queueLayout?.classList.add("hidden");
    directLayout?.classList.remove("hidden");
    btnDirect?.classList.add("bg-black", "text-white", "dark:bg-white", "dark:text-black", "shadow-sm");
    btnDirect?.classList.remove("border", "border-gray-300", "dark:border-gray-700");
    btnQueue?.classList.remove("bg-black", "text-white", "dark:bg-white", "dark:text-black", "shadow-sm");
    btnQueue?.classList.add("border", "border-gray-300", "dark:border-gray-700");
  }
}

function enableKasirNotifications() {
  if (!("Notification" in window)) {
    showToast("Browser tidak mendukung notifikasi desktop", "error");
    return;
  }
  Notification.requestPermission().then((perm) => {
    const label = document.getElementById("kasir-notif-label");
    if (perm === "granted") {
      if (label) label.textContent = "Notifikasi Kasir Aktif";
      playCashierNewOrderChime();
      showToast("Notifikasi pesanan baru kasir aktif", "success");
    } else {
      if (label) label.textContent = "Notifikasi Ditolak";
      showToast("Izin notifikasi ditolak", "error");
    }
  });
}

function playCashierNewOrderChime() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const now = ctx.currentTime;

    // Nada 1: C5 (523.25 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(523.25, now);
    gain1.gain.setValueAtTime(0.3, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.6);

    // Nada 2: G5 (783.99 Hz)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(783.99, now + 0.15);
    gain2.gain.setValueAtTime(0.35, now + 0.15);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.15);
    osc2.stop(now + 1.0);
  } catch (err) {
    console.log("Audio chime error:", err);
  }
}

function triggerKasirDesktopNotification(title, body) {
  playCashierNewOrderChime();
  if (navigator.vibrate) {
    navigator.vibrate([250, 100, 250]);
  }
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body, icon: "/favicon.ico" });
    } catch {}
  }
}

function filterKasirQueueByNumber() {
  const searchInput = document.getElementById("search-queue-number-input");
  const keyword = (searchInput?.value || "").toLowerCase().trim();

  if (!keyword) {
    renderKasirOrdersList(activePendingOrders);
    return;
  }

  const filtered = activePendingOrders.filter((ord) => {
    const qNum = (ord.queue_number || "").toLowerCase();
    const code = (ord.code || "").toLowerCase();
    const cust = (ord.customer_name || "").toLowerCase();
    const table = (ord.table_number || "").toLowerCase();
    return (
      qNum.includes(keyword) ||
      code.includes(keyword) ||
      cust.includes(keyword) ||
      table.includes(keyword)
    );
  });

  renderKasirOrdersList(filtered);
}

function renderKasirOrdersList(orders) {
  const listEl = document.getElementById("kasir-pending-orders-list");
  if (!listEl) return;

  if (orders.length === 0) {
    listEl.innerHTML = '<div class="text-center py-12 text-gray-400 font-serif-pos">Tidak ada pesanan yang sesuai dengan pencarian.</div>';
    return;
  }

  listEl.innerHTML = orders.map((ord) => {
    let badgeHtml = '';
    let actionBtnHtml = '';

    if (ord.status === 'PENDING') {
      badgeHtml = `
        <span class="px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          ⏳ MENUNGGU KASIR (CASH)
        </span>
      `;
      actionBtnHtml = `
        <button 
          type="button" 
          onclick="openCashierOrderPaymentModal(${ord.id})" 
          class="px-4 py-2 bg-black text-white dark:bg-white dark:text-black font-bold text-xs uppercase tracking-wider rounded-lg hover:opacity-90 shadow"
        >
          Terima Pembayaran Cash
        </button>
      `;
    } else if (ord.status === 'PROCESSING') {
      badgeHtml = `
        <span class="px-2.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
          SEDANG DIMASAK
        </span>
      `;
      actionBtnHtml = `
        <button 
          type="button" 
          onclick="markOrderReady(${ord.id})" 
          class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow"
        >
          Tandai Makanan Telah Siap
        </button>
      `;
    } else if (ord.status === 'READY') {
      badgeHtml = `
        <span class="px-2.5 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300">
          MAKANAN SIAP DIAMBIL
        </span>
      `;
      actionBtnHtml = `
        <button 
          type="button" 
          onclick="markOrderCompleted(${ord.id})" 
          class="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow"
        >
          Pesanan Selesai / Diserahkan
        </button>
      `;
    }

    return `
      <div class="border-2 border-black dark:border-gray-700 rounded-xl p-4 bg-white dark:bg-gray-900 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <span class="font-serif-pos font-black text-lg">${ord.queue_number || 'No 0-1'}</span>
            <span class="font-mono text-xs text-gray-500">(${ord.code})</span>
            ${badgeHtml}
          </div>
          <div class="text-xs text-gray-600 dark:text-gray-400 mt-1">
            <strong>Pelanggan:</strong> ${ord.customer_name || 'Pelanggan'} | <strong>Meja:</strong> ${ord.table_number || '-'} | <strong>Waktu:</strong> ${ord.created_at.slice(11, 16)}
          </div>
        </div>

        <div class="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-2 md:pt-0">
          <div class="text-right">
            <div class="text-[11px] text-gray-400">Total Tagihan:</div>
            <div class="font-serif-pos font-bold text-base">Rp ${ord.total.toLocaleString("id-ID")}</div>
          </div>
          ${actionBtnHtml}
        </div>
      </div>
    `;
  }).join("");
}

async function loadPendingOrders(isBackground = false) {
  const badgeEl = document.getElementById("badge-pending-count");

  try {
    const orders = await api.getActiveOrders();
    activePendingOrders = orders;

    // Deteksi pesanan baru untuk notifikasi kasir
    const currentPending = orders.filter(o => o.status === 'PENDING');
    
    // Cek apakah ada pesanan baru yang belum pernah dilihat kasir
    let hasBrandNewOrder = false;
    let latestNewOrder = null;

    currentPending.forEach(ord => {
      if (!knownKasirPendingIds.has(ord.id)) {
        hasBrandNewOrder = true;
        latestNewOrder = ord;
        knownKasirPendingIds.add(ord.id);
      }
    });

    if (hasBrandNewOrder && isBackground && latestNewOrder) {
      triggerKasirDesktopNotification(
        "Pesanan Baru Masuk",
        `Antrean: ${latestNewOrder.queue_number} (Meja ${latestNewOrder.table_number || '-'}) - Rp ${latestNewOrder.total.toLocaleString("id-ID")}`
      );
      showToast(`Pesanan Baru: ${latestNewOrder.queue_number} (${latestNewOrder.customer_name})`, "success");
    }

    if (badgeEl) {
      if (currentPending.length > 0) {
        badgeEl.textContent = currentPending.length;
        badgeEl.classList.remove("hidden");
      } else {
        badgeEl.classList.add("hidden");
      }
    }

    filterKasirQueueByNumber();
  } catch (err) {
    console.error("Gagal memuat antrean kasir:", err);
  }
}

async function markOrderReady(orderId) {
  try {
    await api.setOrderReady(orderId);
    showToast("Status pesanan diubah: Makanan Telah Siap", "success");
    loadPendingOrders();
  } catch (err) {
    showToast("Gagal memperbarui status: " + err.message, "error");
  }
}

async function markOrderCompleted(orderId) {
  try {
    await api.setOrderCompleted(orderId);
    showToast("Pesanan selesai diserahkan ke pelanggan", "success");
    loadPendingOrders();
  } catch (err) {
    showToast("Gagal memperbarui status: " + err.message, "error");
  }
}

function openCashierOrderPaymentModal(orderId) {
  const order = activePendingOrders.find((o) => o.id === orderId);
  if (!order) return;

  currentPendingOrderId = orderId;

  document.getElementById("queue-pay-number").textContent = order.queue_number || "No 0-1";
  document.getElementById("queue-pay-code").textContent = order.code;
  document.getElementById("queue-pay-customer").textContent = `${order.customer_name} (Meja ${order.table_number || '-'})`;
  document.getElementById("queue-pay-total").textContent = `Rp ${order.total.toLocaleString("id-ID")}`;

  const paidInput = document.getElementById("queue-pay-paid-input");
  const changeEl = document.getElementById("queue-pay-change-preview");

  if (paidInput) {
    paidInput.value = "";
    paidInput.oninput = () => {
      const paid = Number(paidInput.value) || 0;
      const change = Math.max(0, paid - order.total);
      if (changeEl) changeEl.textContent = `Rp ${change.toLocaleString("id-ID")}`;
    };
  }

  openModal("modal-cashier-pay-pending");
  setTimeout(() => paidInput?.focus(), 100);
}

async function confirmPendingOrderPayment() {
  const order = activePendingOrders.find((o) => o.id === currentPendingOrderId);
  if (!order) return;

  const paidInput = document.getElementById("queue-pay-paid-input");
  const paidAmount = Number(paidInput?.value) || 0;

  if (paidAmount < order.total) {
    showToast(`Uang tunai kurang! Total tagihan: Rp ${order.total.toLocaleString("id-ID")}`, "error");
    paidInput?.focus();
    return;
  }

  try {
    const receipt = await api.confirmCashierPayment(order.id, { paidAmount });
    closeModal("modal-cashier-pay-pending");
    loadPendingOrders();
    loadProducts(); // Update sisa stok

    openReceiptModal(receipt);
    showToast("Pembayaran pesanan berhasil dikonfirmasi!", "success");
  } catch (err) {
    showToast(`Gagal memproses pembayaran: ${err.message}`, "error");
  }
}

// Pasang fungsi ke window scope agar handler onclick pada HTML berfungsi
window.quickFillLogin = quickFillLogin;
window.incrementProductQuantity = incrementProductQuantity;
window.decrementProductQuantity = decrementProductQuantity;
window.removeCartItem = removeCartItem;
window.openReceiptModal = openReceiptModal;
window.closeReceiptModal = closeReceiptModal;
window.openModal = openModal;
window.closeModal = closeModal;
window.openProductEditModal = openProductEditModal;
window.updateQuickEditMarginPreview = updateQuickEditMarginPreview;
window.submitQuickEditProduct = submitQuickEditProduct;
window.deleteCurrentQuickEditProduct = deleteCurrentQuickEditProduct;
window.handleExcelProductImport = handleExcelProductImport;
window.downloadExcelProductTemplate = downloadExcelProductTemplate;
window.filterInventoryTable = filterInventoryTable;
window.openModalCreateProduct = openModalCreateProduct;
window.deleteProductById = deleteProductById;
window.deleteVoucherById = deleteVoucherById;
window.deleteUserById = deleteUserById;
window.toggleThemeSetting = toggleThemeSetting;
window.toggleLanguageSetting = toggleLanguageSetting;
window.confirmQrisPayment = confirmQrisPayment;
window.toggleSidebar = toggleSidebar;
window.togglePasswordVisibility = togglePasswordVisibility;
window.switchKasirSubTab = switchKasirSubTab;
window.loadPendingOrders = loadPendingOrders;
window.openCashierOrderPaymentModal = openCashierOrderPaymentModal;
window.confirmPendingOrderPayment = confirmPendingOrderPayment;
window.markOrderReady = markOrderReady;
window.markOrderCompleted = markOrderCompleted;
window.enableKasirNotifications = enableKasirNotifications;
window.filterKasirQueueByNumber = filterKasirQueueByNumber;

// Background polling antrean pesanan baru untuk kasir setiap 3 detik
setInterval(() => {
  if (state.user) {
    loadPendingOrders(true);
  }
}, 3000);
