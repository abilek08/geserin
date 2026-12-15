import fs from "node:fs";
import path from "node:path";
import { getDb } from "./db.ts";
import { hashPassword } from "../utils/crypto.ts";
import { logger } from "../utils/logger.ts";

function addColumnIfNotExists(
  tableName: string,
  columnName: string,
  columnDefinition: string
): void {
  const db = getDb();
  const infoStmt = db.prepare(`PRAGMA table_info(${tableName})`);
  const columns = infoStmt.all() as Array<{ name: string }>;
  const exists = columns.some((col) => col.name === columnName);

  if (!exists) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDefinition};`);
  }
}

export function runMigrations(): void {
  const db = getDb();
  const schemaPath = path.resolve(process.cwd(), "src/database/schema.sql");
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`Schema file not found at: ${schemaPath}`);
  }

  // 1. Jalankan schema utama
  const sql = fs.readFileSync(schemaPath, "utf-8");
  db.exec(sql);

  // 2. Pastikan kolom-kolom baru tersedia pada tabel yang mungkin sudah ada sebelumnya
  addColumnIfNotExists("products", "cost_price", "INTEGER NOT NULL DEFAULT 0 CHECK (cost_price >= 0)");
  addColumnIfNotExists("products", "unit", "TEXT NOT NULL DEFAULT 'pcs'");
  addColumnIfNotExists("products", "image_url", "TEXT");

  addColumnIfNotExists("transactions", "queue_number", "TEXT");
  addColumnIfNotExists("transactions", "customer_name", "TEXT DEFAULT 'Pelanggan'");
  addColumnIfNotExists("transactions", "cashier_name", "TEXT DEFAULT 'Kasir'");
  addColumnIfNotExists("transactions", "payment_method", "TEXT NOT NULL DEFAULT 'CASH'");
  addColumnIfNotExists("transactions", "status", "TEXT NOT NULL DEFAULT 'PAID' CHECK (status IN ('PENDING', 'PROCESSING', 'READY', 'PAID', 'CANCELLED'))");
  addColumnIfNotExists("transactions", "table_number", "TEXT DEFAULT '-'");
  addColumnIfNotExists("transactions", "subtotal", "INTEGER NOT NULL DEFAULT 0 CHECK (subtotal >= 0)");
  addColumnIfNotExists("transactions", "voucher_code", "TEXT");
  addColumnIfNotExists("transactions", "discount_amount", "INTEGER NOT NULL DEFAULT 0 CHECK (discount_amount >= 0)");

  addColumnIfNotExists("transaction_items", "cost_price", "INTEGER NOT NULL DEFAULT 0 CHECK (cost_price >= 0)");

  // 2b. Pastikan CHECK constraint status pada tabel transactions mencakup PROCESSING dan READY
  const txTableInfo = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'transactions'")
    .get() as { sql: string } | undefined;

  if (txTableInfo?.sql && !txTableInfo.sql.includes("'PROCESSING'")) {
    logger.info("Memperbarui CHECK constraint status pada tabel transactions...");
    db.exec(`
      PRAGMA foreign_keys = OFF;
      CREATE TABLE transactions_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code TEXT NOT NULL UNIQUE,
          queue_number TEXT,
          customer_name TEXT DEFAULT 'Pelanggan',
          table_number TEXT DEFAULT '-',
          cashier_name TEXT DEFAULT 'Kasir',
          payment_method TEXT NOT NULL DEFAULT 'CASH',
          status TEXT NOT NULL DEFAULT 'PAID' CHECK (status IN ('PENDING', 'PROCESSING', 'READY', 'PAID', 'CANCELLED')),
          subtotal INTEGER NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
          voucher_code TEXT,
          discount_amount INTEGER NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
          total INTEGER NOT NULL CHECK (total >= 0),
          paid_amount INTEGER NOT NULL CHECK (paid_amount >= 0),
          change INTEGER NOT NULL DEFAULT 0 CHECK (change >= 0),
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      INSERT INTO transactions_new (
          id, code, queue_number, customer_name, table_number, cashier_name,
          payment_method, status, subtotal, voucher_code, discount_amount,
          total, paid_amount, change, created_at
      )
      SELECT
          id, code, queue_number, customer_name, table_number, cashier_name,
          payment_method, status, subtotal, voucher_code, discount_amount,
          total, paid_amount, change, created_at
      FROM transactions;
      DROP TABLE transactions;
      ALTER TABLE transactions_new RENAME TO transactions;
      CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at);
      PRAGMA foreign_keys = ON;
    `);
    logger.info("Pembaruan CHECK constraint tabel transactions selesai.");
  }

  // 3. Seed data pengguna awal jika kosong
  const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
  if (userCount.count === 0) {
    const insertUser = db.prepare(
      "INSERT INTO users (full_name, username, password_hash, role) VALUES (?, ?, ?, ?)"
    );
    insertUser.run("Abil Admin", "admin", hashPassword("admin123"), "admin");
    insertUser.run("Caitly Kasir", "caitly", hashPassword("kasir123"), "kasir");
    logger.info("Seeding data default pengguna berhasil.");
  }

  // 4. Seed kategori awal jika kosong
  const catCount = db.prepare("SELECT COUNT(*) as count FROM categories").get() as { count: number };
  if (catCount.count === 0) {
    const insertCat = db.prepare("INSERT INTO categories (name) VALUES (?)");
    insertCat.run("Buah");
    insertCat.run("Makanan");
    insertCat.run("Minuman");
    insertCat.run("Sembako");
    insertCat.run("Snack");
  }

  // 5. Seed produk sesuai desain kasir UI.pdf jika produk masih default/kosong
  const productCount = db.prepare("SELECT COUNT(*) as count FROM products").get() as { count: number };
  // Jika produk hanya sedikit atau ada sampel 'anu', periksa apakah produk GESERIN sudah ada
  const pisangExists = db.prepare("SELECT id FROM products WHERE name = 'pisang'").get();
  if (!pisangExists) {
    // Ambil ID kategori
    const getCatId = (name: string): number | null => {
      const row = db.prepare("SELECT id FROM categories WHERE name = ?").get(name) as { id: number } | undefined;
      return row ? row.id : null;
    };

    const insertProd = db.prepare(
      "INSERT INTO products (category_id, name, price, cost_price, stock, unit, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );

    // Produk sesuai halaman 2 dan 5 PDF:
    // Pisang (Halaman 2: pisang Rp 100, 100 pcs)
    insertProd.run(getCatId("Buah"), "pisang", 100, 70, 100, "pcs", "banana");
    // Indomi goot (Halaman 2 Cart: indomi goot, 1 lusin, Rp 100)
    insertProd.run(getCatId("Makanan"), "indomi goot", 100, 80, 50, "lusin", "noodle");
    // Fruit tea (Halaman 2 Cart: fruit tea, 1 500 ml, Rp 100)
    insertProd.run(getCatId("Minuman"), "fruit tea", 100, 70, 80, "500 ml", "tea");
    // Indomie rebus (Halaman 5 Struk: indomie rebus, 1x lusin x 36.000, Rp 36.000)
    insertProd.run(getCatId("Makanan"), "indomie rebus", 36000, 30000, 25, "lusin", "noodle");
    // Minyak goreng (Halaman 5 Struk: minyak goreng, 1x 500ml x 39.000, Rp 39.000)
    insertProd.run(getCatId("Sembako"), "minyak goreng", 39000, 32000, 40, "500ml", "oil");
    // Es krim walls (Halaman 5 Struk: es krim walls, 1x 5.000, Rp 5.000)
    insertProd.run(getCatId("Snack"), "es krim walls", 5000, 3500, 30, "pcs", "icecream");

    // Menu Makanan Resto & Mie Pedas ala Gacoan
    insertProd.run(getCatId("Makanan"), "Mie Gacoan (Manis Pedas)", 12000, 8000, 100, "porsi", "noodle");
    insertProd.run(getCatId("Makanan"), "Mie Hompimpa (Asin Pedas)", 12000, 8000, 100, "porsi", "noodle");
    insertProd.run(getCatId("Snack"), "Udang Keju", 10000, 6500, 60, "porsi", "dimsum");
    insertProd.run(getCatId("Snack"), "Udang Rambutan", 10000, 6500, 60, "porsi", "dimsum");
    insertProd.run(getCatId("Snack"), "Pangsit Goreng", 10000, 6000, 80, "porsi", "dimsum");
    insertProd.run(getCatId("Minuman"), "Es Gobak Sodor", 9000, 5000, 80, "gelas", "tea");
    insertProd.run(getCatId("Minuman"), "Es Teklek", 7000, 4000, 80, "gelas", "tea");

    logger.info("Seeding data default produk sesuai referensi kasir UI.pdf berhasil.");
  }

  // 5b. Pastikan menu makanan restoran & mie pedas ala Gacoan tersedia
  const mieGacoanExists = db.prepare("SELECT id FROM products WHERE name = 'Mie Gacoan (Manis Pedas)'").get();
  if (!mieGacoanExists) {
    const getCatId = (name: string): number | null => {
      const row = db.prepare("SELECT id FROM categories WHERE name = ?").get(name) as { id: number } | undefined;
      return row ? row.id : null;
    };
    const insertProd = db.prepare(
      "INSERT INTO products (category_id, name, price, cost_price, stock, unit, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    insertProd.run(getCatId("Makanan"), "Mie Gacoan (Manis Pedas)", 12000, 8000, 100, "porsi", "noodle");
    insertProd.run(getCatId("Makanan"), "Mie Hompimpa (Asin Pedas)", 12000, 8000, 100, "porsi", "noodle");
    insertProd.run(getCatId("Snack"), "Udang Keju", 10000, 6500, 60, "porsi", "dimsum");
    insertProd.run(getCatId("Snack"), "Udang Rambutan", 10000, 6500, 60, "porsi", "dimsum");
    insertProd.run(getCatId("Snack"), "Pangsit Goreng", 10000, 6000, 80, "porsi", "dimsum");
    insertProd.run(getCatId("Minuman"), "Es Gobak Sodor", 9000, 5000, 80, "gelas", "tea");
    insertProd.run(getCatId("Minuman"), "Es Teklek", 7000, 4000, 80, "gelas", "tea");
    logger.info("Seeding data menu makanan restoran ala Gacoan berhasil.");
  }

  // 6. Seed voucher sesuai desain kasir UI.pdf
  const voucherCount = db.prepare("SELECT COUNT(*) as count FROM vouchers").get() as { count: number };
  if (voucherCount.count === 0) {
    const insertVoucher = db.prepare(
      "INSERT INTO vouchers (code, discount_type, discount_value, stock, min_purchase) VALUES (?, ?, ?, ?, ?)"
    );
    // Voucher sesuai Halaman 2: "kode voucher: kimpul_suka" dan Halaman 5 "diskon: 10 %"
    insertVoucher.run("kimpul_suka", "PERCENT", 10, 50, 0);
    insertVoucher.run("DISKON50", "FIXED", 50000, 20, 100000);
    insertVoucher.run("HEMAT10", "PERCENT", 10, 100, 5000);
    insertVoucher.run("GESERIN20", "PERCENT", 20, 30, 20000);

    logger.info("Seeding data default voucher berhasil.");
  }
}

if (process.argv[1]?.endsWith("migrate.ts")) {
  runMigrations();
  console.log("Database migrations successfully executed.");
}