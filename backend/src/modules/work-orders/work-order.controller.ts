import { Request, Response } from "express";
import { WorkOrderService } from "./work-order.service";
import { WorkOrderStatus } from "./work-order.model";

export class WorkOrderController {

  constructor(private workOrderService = new WorkOrderService()) {}

  async create(req: Request, res: Response) {
    const id = await this.workOrderService.create(req.body.name);
    res.json({ id });
  }

  async updateStatus(req: Request, res: Response) {
    const id = Number(req.params.id);
    const status = req.body.status as WorkOrderStatus;
    await this.workOrderService.updateStatus(id, status);
    res.json({ id, status });
  }

  async list(_: Request, res: Response) {
    const workOrders = await this.workOrderService.findAll();
    res.json({ workOrders });
  }

  async getById(req: Request, res: Response) {
    const id = Number(req.params.id);
    const workOrder = await this.workOrderService.findById(id);
    res.json({ workOrder });
  }
}
