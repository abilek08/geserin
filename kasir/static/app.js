let products = [];
let categories = [];
let cart = []; // { productId, name, price, quantity, stock }

// Format Rupiah
function formatRp(num) {
    return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

// Tab Switching
function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));
    
    document.getElementById(`tab-${tabId}`).classList.add('active');
    event?.target?.classList.add('active');

    if (tabId === 'kasir' || tabId === 'produk') {
        loadProducts();
        loadCategories();
    } else if (tabId === 'riwayat') {
        loadTransactions();
    }
}

// Load Categories
async function loadCategories() {
    try {
        const res = await fetch('/api/v1/categories');
        const json = await res.json();
        categories = json.data || [];
        
        const catSelect = document.getElementById('prod-category');
        if (catSelect) {
            catSelect.innerHTML = '<option value="">-- Tanpa Kategori --</option>' + 
                categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        }
    } catch (err) {
        console.error('Error load categories:', err);
    }
}

// Load Products
async function loadProducts() {
    try {
        const res = await fetch('/api/v1/products');
        const json = await res.json();
        products = json.data || [];
        renderPosProducts();
        renderProductTable();
    } catch (err) {
        console.error('Error load products:', err);
    }
}

// Render POS Products (Pilihan di Kasir)
function renderPosProducts() {
    const container = document.getElementById('pos-product-list');
    if (!container) return;

    if (products.length === 0) {
        container.innerHTML = '<p>Belum ada produk. Tambahkan produk di tab Manajemen Produk.</p>';
        return;
    }

    container.innerHTML = products.map(p => `
        <div class="prod-card" onclick="addToCart(${p.id})">
            <div class="prod-title">${p.name}</div>
            <div class="prod-category">${p.category_name || 'Umum'}</div>
            <div class="prod-price">${formatRp(p.price)}</div>
            <div class="prod-stock">Stok: ${p.stock}</div>
        </div>
    `).join('');
}

// Cart Functions
function addToCart(productId) {
    const prod = products.find(p => p.id === productId);
    if (!prod) return;

    if (prod.stock <= 0) {
        alert(`Stok produk '${prod.name}' sudah habis!`);
        return;
    }

    const existing = cart.find(item => item.productId === productId);
    if (existing) {
        if (existing.quantity >= prod.stock) {
            alert(`Jumlah melebihi stok yang tersedia (${prod.stock})!`);
            return;
        }
        existing.quantity += 1;
    } else {
        cart.push({
            productId: prod.id,
            name: prod.name,
            price: prod.price,
            quantity: 1,
            stock: prod.stock
        });
    }

    renderCart();
}

function updateCartQty(productId, delta) {
    const item = cart.find(i => i.productId === productId);
    if (!item) return;

    const newQty = item.quantity + delta;
    if (newQty <= 0) {
        removeFromCart(productId);
        return;
    }

    if (newQty > item.stock) {
        alert(`Jumlah melebihi sisa stok (${item.stock})!`);
        return;
    }

    item.quantity = newQty;
    renderCart();
}

function removeFromCart(productId) {
    cart = cart.filter(i => i.productId !== productId);
    renderCart();
}

function renderCart() {
    const tbody = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');
    if (!tbody || !totalEl) return;

    if (cart.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Keranjang masih kosong</td></tr>';
        totalEl.textContent = formatRp(0);
        calculateChange();
        return;
    }

    let grandTotal = 0;
    tbody.innerHTML = cart.map(item => {
        const subtotal = item.price * item.quantity;
        grandTotal += subtotal;
        return `
            <tr>
                <td>${item.name}</td>
                <td>${formatRp(item.price)}</td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="updateCartQty(${item.productId}, -1)">-</button>
                    <span style="margin: 0 4px;">${item.quantity}</span>
                    <button class="btn btn-secondary btn-sm" onclick="updateCartQty(${item.productId}, 1)">+</button>
                </td>
                <td>${formatRp(subtotal)}</td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="removeFromCart(${item.productId})">&times;</button>
                </td>
            </tr>
        `;
    }).join('');

    totalEl.textContent = formatRp(grandTotal);
    calculateChange();
}

// Calculate Change
function calculateChange() {
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const paidInput = document.getElementById('paid-amount');
    const changeEl = document.getElementById('cart-change');
    const paid = Number(paidInput?.value || 0);

    const change = paid - total;
    if (changeEl) {
        if (change >= 0) {
            changeEl.textContent = formatRp(change);
            changeEl.style.color = '#16a34a';
        } else {
            changeEl.textContent = '-' + formatRp(Math.abs(change));
            changeEl.style.color = '#dc2626';
        }
    }
}

document.getElementById('paid-amount')?.addEventListener('input', calculateChange);

// Process Checkout
async function processCheckout() {
    if (cart.length === 0) {
        alert('Keranjang belanja masih kosong!');
        return;
    }

    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const paidInput = document.getElementById('paid-amount');
    const paid = Number(paidInput?.value || 0);

    if (paid < total) {
        alert(`Uang pembayaran kurang! Total: ${formatRp(total)}, Dibayar: ${formatRp(paid)}`);
        return;
    }

    const payload = {
        paidAmount: paid,
        items: cart.map(item => ({
            productId: item.productId,
            quantity: item.quantity
        }))
    };

    try {
        const res = await fetch('/api/v1/transactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const json = await res.json();
        if (!res.ok) {
            alert('Gagal checkout: ' + (json.error?.message || 'Terjadi kesalahan'));
            return;
        }

        // Tampilkan Struk
        showReceipt(json.data);

        // Reset Cart & reload data
        cart = [];
        paidInput.value = '';
        renderCart();
        loadProducts();
    } catch (err) {
        alert('Error memproses checkout: ' + err.message);
    }
}

// Show Receipt Modal
function showReceipt(data) {
    const paper = document.getElementById('receipt-paper');
    if (!paper) return;

    paper.innerHTML = `
        <div class="receipt-header">
            <h3>STRUK PEMBAYARAN KASIR</h3>
            <div>No. Transaksi: ${data.code}</div>
            <div>Waktu: ${new Date(data.createdAt).toLocaleString('id-ID')}</div>
        </div>
        <table style="width: 100%; margin: 8px 0;">
            ${data.items.map(i => `
                <tr>
                    <td>${i.name} x ${i.quantity}</td>
                    <td style="text-align: right;">${formatRp(i.subtotal)}</td>
                </tr>
            `).join('')}
        </table>
        <div class="receipt-footer">
            <div style="display: flex; justify-content: space-between;">
                <strong>TOTAL:</strong>
                <strong>${formatRp(data.total)}</strong>
            </div>
            <div style="display: flex; justify-content: space-between;">
                <span>Bayar:</span>
                <span>${formatRp(data.paidAmount)}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
                <span>Kembalian:</span>
                <span>${formatRp(data.change)}</span>
            </div>
        </div>
    `;

    document.getElementById('receipt-modal').classList.add('show');
}

// Product CRUD Table
function renderProductTable() {
    const tbody = document.getElementById('product-table-body');
    if (!tbody) return;

    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Belum ada data produk</td></tr>';
        return;
    }

    tbody.innerHTML = products.map(p => `
        <tr>
            <td>${p.id}</td>
            <td><strong>${p.name}</strong></td>
            <td>${p.category_name || '-'}</td>
            <td>${formatRp(p.price)}</td>
            <td>${p.stock}</td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick="showEditProductModal(${p.id})">Edit</button>
                <button class="btn btn-danger btn-sm" onclick="handleDeleteProduct(${p.id}, '${p.name}')">Hapus</button>
            </td>
        </tr>
    `).join('');
}

// Add/Edit Product Modal
function showAddProductModal() {
    document.getElementById('modal-product-title').textContent = 'Tambah Produk';
    document.getElementById('prod-id').value = '';
    document.getElementById('prod-name').value = '';
    document.getElementById('prod-category').value = '';
    document.getElementById('prod-price').value = '';
    document.getElementById('prod-stock').value = '';
    document.getElementById('product-modal').classList.add('show');
}

function showEditProductModal(id) {
    const prod = products.find(p => p.id === id);
    if (!prod) return;

    document.getElementById('modal-product-title').textContent = 'Edit Produk #' + id;
    document.getElementById('prod-id').value = prod.id;
    document.getElementById('prod-name').value = prod.name;
    document.getElementById('prod-category').value = prod.category_id || '';
    document.getElementById('prod-price').value = prod.price;
    document.getElementById('prod-stock').value = prod.stock;
    document.getElementById('product-modal').classList.add('show');
}

async function handleProductSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('prod-id').value;
    const name = document.getElementById('prod-name').value.trim();
    const categoryId = document.getElementById('prod-category').value || null;
    const price = Number(document.getElementById('prod-price').value);
    const stock = Number(document.getElementById('prod-stock').value);

    const payload = {
        name,
        categoryId: categoryId ? Number(categoryId) : null,
        price,
        stock
    };

    try {
        const url = id ? `/api/v1/products/${id}` : '/api/v1/products';
        const method = id ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const json = await res.json();
        if (!res.ok) {
            alert('Gagal: ' + (json.error?.message || 'Gagal menyimpan'));
            return;
        }

        closeModal('product-modal');
        loadProducts();
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function handleDeleteProduct(id, name) {
    if (!confirm(`Hapus produk '${name}'?`)) return;

    try {
        const res = await fetch(`/api/v1/products/${id}`, { method: 'DELETE' });
        const json = await res.json();
        if (!res.ok) {
            alert('Gagal menghapus: ' + (json.error?.message || 'Error'));
            return;
        }
        loadProducts();
    } catch (err) {
        alert('Error menghapus: ' + err.message);
    }
}

// Add Category
async function handleAddCategory(e) {
    e.preventDefault();
    const input = document.getElementById('cat-name-input');
    const name = input.value.trim();
    if (!name) return;

    try {
        const res = await fetch('/api/v1/categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name })
        });
        const json = await res.json();
        if (!res.ok) {
            alert('Gagal: ' + (json.error?.message || 'Error'));
            return;
        }
        input.value = '';
        alert(`Kategori '${name}' berhasil ditambahkan!`);
        loadCategories();
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

// Transactions History
async function loadTransactions() {
    const tbody = document.getElementById('tx-table-body');
    if (!tbody) return;

    try {
        const res = await fetch('/api/v1/transactions');
        const json = await res.json();
        const list = json.data || [];

        if (list.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center">Belum ada riwayat transaksi</td></tr>';
            return;
        }

        tbody.innerHTML = list.map(tx => `
            <tr>
                <td>${tx.id}</td>
                <td><strong>${tx.code}</strong></td>
                <td>${new Date(tx.created_at).toLocaleString('id-ID')}</td>
                <td>${formatRp(tx.total)}</td>
                <td>${formatRp(tx.paid_amount)}</td>
                <td>${formatRp(tx.change)}</td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="viewReceiptDetail(${tx.id})">Lihat Struk</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Error load transactions:', err);
    }
}

async function viewReceiptDetail(id) {
    try {
        const res = await fetch(`/api/v1/transactions/${id}`);
        const json = await res.json();
        if (!res.ok) {
            alert('Gagal memuat struk: ' + (json.error?.message || 'Error'));
            return;
        }
        showReceipt(json.data);
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

// Modal Helper
function closeModal(id) {
    document.getElementById(id)?.classList.remove('show');
}

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    loadCategories();
});
