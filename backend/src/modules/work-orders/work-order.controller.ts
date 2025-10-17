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

  async list(req: Request, res: Response) {
    // NOTE:
    // In a production environment, request query and body parameters should be
    // validated using a proper schema or validation layer before use.
    // This implementation performs only minimal manual parsing to comply with
    // the assignment restriction against adding extra dependencies.
    const limit = Number(req.query.limit) || 20;
    const afterRank = req.query.afterRank !== undefined ? Number(req.query.afterRank) : undefined;
    const afterId = req.query.afterId !== undefined ? Number(req.query.afterId) : undefined;

    const cursor =
      afterRank !== undefined && afterId !== undefined ? { statusRank: afterRank as 0 | 1, id: afterId } : undefined;

    const result = await this.workOrderService.findAll(limit, cursor);

    res.json(result);
  }

  async getById(req: Request, res: Response) {
    const id = Number(req.params.id);
    const workOrder = await this.workOrderService.findById(id);

    res.json({ workOrder });
  }
}
