import { CreateWorkOrderRequest, WorkOrderStatus } from "@shared";
import { Request, Response } from "express";

import { WorkOrderService } from "./work-order.service";

export class WorkOrderController {
  constructor(private workOrderService = new WorkOrderService()) {}

  async create(req: Request<{}, {}, CreateWorkOrderRequest>, res: Response) {
    const id = await this.workOrderService.create(req.body);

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
    const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;

    const afterId = req.query.afterId !== undefined ? Number(req.query.afterId) : undefined;
    const afterStatusRaw = typeof req.query.afterStatus === "string" ? req.query.afterStatus : undefined;

    const afterStatus =
      afterStatusRaw && Object.values(WorkOrderStatus).includes(afterStatusRaw as WorkOrderStatus)
        ? (afterStatusRaw as WorkOrderStatus)
        : undefined;

    const cursor = afterId && afterStatus ? { id: afterId, status: afterStatus } : undefined;

    const result = await this.workOrderService.findAll(limit, cursor, search);

    res.json(result);
  }

  async getById(req: Request, res: Response) {
    const id = Number(req.params.id);
    const workOrder = await this.workOrderService.findById(id);

    res.json({ workOrder });
  }

  async delete(req: Request, res: Response) {
    const id = Number(req.params.id);
    await this.workOrderService.delete(id);

    res.json({ success: true });
  }
}
