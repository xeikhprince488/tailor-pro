import { Request, Response, NextFunction } from 'express';
import { receiptService } from '../services/receipt.service.js';

export const generateCustomerReceipt = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId } = req.params;
    const receipt = await receiptService.generateCustomerReceipt(String(orderId));
    res.status(201).json({
      success: true,
      data: receipt,
    });
  } catch (error) {
    next(error);
  }
};

export const generateWorkerReceipt = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId } = req.params;
    const receipt = await receiptService.generateWorkerReceipt(String(orderId));
    res.status(201).json({
      success: true,
      data: receipt,
    });
  } catch (error) {
    next(error);
  }
};

export const getReceipt = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const receipt = await receiptService.getReceipt(String(id));
    res.status(200).json({
      success: true,
      data: receipt,
    });
  } catch (error) {
    next(error);
  }
};

export const getOrderReceipts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderId } = req.params;
    const receipts = await receiptService.getOrderReceipts(String(orderId));
    res.status(200).json({
      success: true,
      data: receipts,
    });
  } catch (error) {
    next(error);
  }
};
