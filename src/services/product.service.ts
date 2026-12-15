import * as productRepo from "../repositories/product.repository.ts";
import type {
  CreateProductInput,
  UpdateProductInput,
  AdjustStockInput,
} from "../schemas/product.schema.ts";
import { AppError } from "../utils/AppError.ts";

export async function getAllProducts(
  search?: string,
  categoryId?: number
): Promise<productRepo.Product[]> {
  return productRepo.findProducts(search, categoryId);
}

export async function getProductById(id: number): Promise<productRepo.Product> {
  const product = productRepo.findProductById(id);
  if (!product) {
    throw new AppError(`Produk dengan ID ${id} tidak ditemukan`, 404, "PRODUCT_NOT_FOUND");
  }
  return product;
}

export async function createProduct(input: CreateProductInput): Promise<productRepo.Product> {
  return productRepo.createProduct(input);
}

export async function updateProduct(
  id: number,
  input: UpdateProductInput
): Promise<productRepo.Product> {
  const existing = productRepo.findProductById(id);
  if (!existing) {
    throw new AppError(`Produk dengan ID ${id} tidak ditemukan`, 404, "PRODUCT_NOT_FOUND");
  }

  const updated = productRepo.updateProduct(id, input);
  if (!updated) {
    throw new AppError("Gagal memperbarui data produk", 500, "UPDATE_FAILED");
  }
  return updated;
}

export async function adjustStock(
  id: number,
  input: AdjustStockInput
): Promise<productRepo.Product> {
  const existing = productRepo.findProductById(id);
  if (!existing) {
    throw new AppError(`Produk dengan ID ${id} tidak ditemukan`, 404, "PRODUCT_NOT_FOUND");
  }

  const success = productRepo.adjustProductStock(id, input.additionalStock);
  if (!success) {
    throw new AppError("Penyesuaian stok gagal. Stok akhir tidak boleh bernilai negatif", 400, "INVALID_STOCK_ADJUSTMENT");
  }

  const updated = productRepo.findProductById(id);
  return updated!;
}

export async function deleteProduct(id: number): Promise<void> {
  const existing = productRepo.findProductById(id);
  if (!existing) {
    throw new AppError(`Produk dengan ID ${id} tidak ditemukan`, 404, "PRODUCT_NOT_FOUND");
  }
  productRepo.deleteProduct(id);
}