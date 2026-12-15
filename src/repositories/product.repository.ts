import { getDb } from "../database/db.ts";

export interface Product {
  id: number;
  category_id: number | null;
  category_name?: string | null;
  name: string;
  price: number;
  cost_price: number;
  stock: number;
  unit: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateProductInput {
  name: string;
  price: number;
  costPrice?: number;
  stock?: number;
  categoryId?: number | null;
  unit?: string;
  imageUrl?: string | null;
}

export interface UpdateProductInput {
  name?: string;
  price?: number;
  costPrice?: number;
  stock?: number;
  categoryId?: number | null;
  unit?: string;
  imageUrl?: string | null;
}

export function findProducts(search?: string, categoryId?: number): Product[] {
  const db = getDb();
  let sql = `
    SELECT 
      p.id,
      p.category_id,
      c.name AS category_name,
      p.name,
      p.price,
      p.cost_price,
      p.stock,
      p.unit,
      p.image_url,
      p.created_at,
      p.updated_at
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];

  if (search && search.trim() !== "") {
    sql += " AND LOWER(p.name) LIKE LOWER(?)";
    params.push(`%${search.trim()}%`);
  }

  if (categoryId !== undefined && categoryId !== null) {
    sql += " AND p.category_id = ?";
    params.push(categoryId);
  }

  sql += " ORDER BY p.id ASC";

  const stmt = db.prepare(sql);
  return stmt.all(...params) as unknown as Product[];
}

export function findProductById(id: number): Product | null {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT 
      p.id,
      p.category_id,
      c.name AS category_name,
      p.name,
      p.price,
      p.cost_price,
      p.stock,
      p.unit,
      p.image_url,
      p.created_at,
      p.updated_at
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.id = ?
  `);
  return (stmt.get(id) as unknown as Product | undefined) ?? null;
}

export function createProduct(input: CreateProductInput): Product {
  const db = getDb();
  const stmt = db.prepare(
    "INSERT INTO products (category_id, name, price, cost_price, stock, unit, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)"
  );
  const result = stmt.run(
    input.categoryId ?? null,
    input.name,
    input.price,
    input.costPrice ?? 0,
    input.stock ?? 0,
    input.unit ?? "pcs",
    input.imageUrl ?? null
  );
  const insertedId = Number(result.lastInsertRowid);
  const product = findProductById(insertedId);
  if (!product) {
    throw new Error("Gagal mengambil data produk setelah disimpan");
  }
  return product;
}

export function updateProduct(id: number, input: UpdateProductInput): Product | null {
  const db = getDb();
  const existing = findProductById(id);
  if (!existing) return null;

  const stmt = db.prepare(`
    UPDATE products 
    SET 
      name = COALESCE(?, name),
      price = COALESCE(?, price),
      cost_price = COALESCE(?, cost_price),
      stock = COALESCE(?, stock),
      category_id = COALESCE(?, category_id),
      unit = COALESCE(?, unit),
      image_url = COALESCE(?, image_url),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);

  stmt.run(
    input.name ?? null,
    input.price ?? null,
    input.costPrice ?? null,
    input.stock ?? null,
    input.categoryId !== undefined ? input.categoryId : null,
    input.unit ?? null,
    input.imageUrl !== undefined ? input.imageUrl : null,
    id
  );

  return findProductById(id);
}

export function adjustProductStock(id: number, additionalStock: number): boolean {
  const db = getDb();
  const stmt = db.prepare(`
    UPDATE products 
    SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP 
    WHERE id = ? AND (stock + ?) >= 0
  `);
  const result = stmt.run(additionalStock, id, additionalStock);
  return Number(result.changes) > 0;
}

export function decreaseProductStock(id: number, quantity: number): boolean {
  const db = getDb();
  const stmt = db.prepare(
    "UPDATE products SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND stock >= ?"
  );
  const result = stmt.run(quantity, id, quantity);
  return Number(result.changes) > 0;
}

export function deleteProduct(id: number): boolean {
  const db = getDb();
  const stmt = db.prepare("DELETE FROM products WHERE id = ?");
  const result = stmt.run(id);
  return Number(result.changes) > 0;
}