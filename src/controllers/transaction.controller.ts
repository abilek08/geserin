import type { Response, NextFunction } from "express";
import * as transactionService from "../services/transaction.service.ts";
import type { AuthenticatedRequest } from "../middlewares/authMiddleware.ts";

export async function checkout(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cashierName = req.user
      ? `${req.user.username}(kasir)`
      : req.body.cashierName;
    const receipt = await transactionService.checkout(req.body, cashierName);
    res.status(201).json({
      data: receipt,
    });
  } catch (error) {
    next(error);
  }
}

export async function createCustomerOrder(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const receipt = await transactionService.createCustomerOrder(req.body);
    res.status(201).json({
      data: receipt,
    });
  } catch (error) {
    next(error);
  }
}

export async function confirmCashierPayment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const cashierName = req.user
      ? `${req.user.username}(kasir)`
      : req.body.cashierName || "caitly(kasir)";
    const receipt = await transactionService.confirmCashierPayment(
      id,
      req.body,
      cashierName
    );
    res.status(200).json({
      data: receipt,
    });
  } catch (error) {
    next(error);
  }
}

export async function getPendingOrders(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const list = await transactionService.getPendingOrders();
    res.status(200).json({
      data: list,
    });
  } catch (error) {
    next(error);
  }
}

export async function setOrderReady(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const receipt = await transactionService.setOrderReady(id);
    res.status(200).json({
      data: receipt,
    });
  } catch (error) {
    next(error);
  }
}

export async function setOrderCompleted(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const receipt = await transactionService.setOrderCompleted(id);
    res.status(200).json({
      data: receipt,
    });
  } catch (error) {
    next(error);
  }
}

export async function getActiveOrders(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const list = await transactionService.getActiveOrders();
    res.status(200).json({
      data: list,
    });
  } catch (error) {
    next(error);
  }
}

export async function getTransactionById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const receipt = await transactionService.getTransactionReceipt(id);
    res.status(200).json({
      data: receipt,
    });
  } catch (error) {
    next(error);
  }
}

export async function getTransactions(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const list = await transactionService.getTransactions();
    res.status(200).json({
      data: list,
    });
  } catch (error) {
    next(error);
  }
}