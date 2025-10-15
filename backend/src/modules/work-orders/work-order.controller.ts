import { Request, Response, NextFunction } from "express";
import { WorkOrderService } from "./work-order.service";
import { WorkOrderStatus } from "./work-order.model";

const service = new WorkOrderService();

export class WorkOrderController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const id = await service.create(req.body.name);
      res.json({ id });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const status = req.body.status as WorkOrderStatus;
      await service.updateStatus(id, status);
      res.json({ id, status });
    } catch (err) {
      next(err);
    }
  }

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const workOrders = await service.findAll();
      res.json({ workOrders });
    } catch (err) {
      next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const workOrder = await service.findById(id);
      res.json({ workOrder });
    } catch (err) {
      next(err);
    }
  }
}
