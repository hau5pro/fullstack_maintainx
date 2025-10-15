import { Request, Response } from "express";
import { WorkOrderService } from "./work-order.service";
import { WorkOrderStatus } from "./work-order.model";

const service = new WorkOrderService();

export class WorkOrderController {
  async create(req: Request, res: Response) {
    const id = await service.create(req.body.name);
    res.json({ id });
  }

  async updateStatus(req: Request, res: Response) {
    const id = Number(req.params.id);
    const status = req.body.status as WorkOrderStatus;
    await service.updateStatus(id, status);
    res.json({ id, status });
  }

  async list(_: Request, res: Response) {
    const workOrders = await service.findAll();
    res.json({ workOrders });
  }

  async getById(req: Request, res: Response) {
    const id = Number(req.params.id);
    const workOrder = await service.findById(id);
    res.json({ workOrder });
  }
}
