import type { Request, Response, NextFunction } from "express";
import * as productService from "../services/product.service.ts";

export async function getProducts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
    const products = await productService.getAllProducts(search, categoryId);
    res.status(200).json({
      data: products,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const product = await productService.getProductById(id);
    res.status(200).json({
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function createProduct(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const product = await productService.createProduct(req.body);
    res.status(201).json({
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProduct(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const product = await productService.updateProduct(id, req.body);
    res.status(200).json({
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function adjustStock(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const product = await productService.adjustStock(id, req.body);
    res.status(200).json({
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    await productService.deleteProduct(id);
    res.status(200).json({
      data: {
        message: "Produk berhasil dihapus",
      },
    });
  } catch (error) {
    next(error);
  }
}