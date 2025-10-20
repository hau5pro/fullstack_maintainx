import { CreateWorkOrderRequest, PaginatedResult, User, WorkOrder, WorkOrderStatus } from "@shared";
import { DatabaseError, NotFoundError, ValidationError } from "../shared/errors";
import { JoinType, db } from "../../db/orm";

import { Tables } from "../../db/tables";

export class WorkOrderService {
  static readonly paginationMaximum = 20;
  static errors = {
    idRequired: "Work order Id is required.",
    nameRequired: "Workd order name is required.",
    assigneesRequired: "0 or more assignees required.",
  };

  async create(request: CreateWorkOrderRequest): Promise<number> {
    if (!request.name?.trim()) {
      throw new ValidationError(WorkOrderService.errors.nameRequired);
    }
    if (!Array.isArray(request.assigneeIds)) {
      throw new ValidationError(WorkOrderService.errors.assigneesRequired);
    }

    try {
      await db.begin();
      const result = await db.insert({
        table: Tables.WorkOrders,
        values: { name: request.name.trim() },
      });
      const workOrderId = result.lastID;
      if (!workOrderId) throw new DatabaseError("Failed to create work order");

      await Promise.all(
        request.assigneeIds.map((userId) =>
          db.insert({
            table: Tables.WorkOrderAssignees,
            values: { work_order_id: workOrderId, user_id: userId },
          })
        )
      );
      await db.commit();
      
      return workOrderId;
    } catch (err) {
      console.error("WorkOrderService.create error:", err);
      await db.rollback();
      throw new DatabaseError("Failed to create work order");
    }
  }

  async updateStatus(id: number, status: WorkOrderStatus): Promise<void> {
    if (!id) throw new ValidationError(WorkOrderService.errors.idRequired);
    if (!Object.values(WorkOrderStatus).includes(status)) {
      throw new ValidationError("Invalid status");
    }

    try {
      const result = await db.update({ table: Tables.WorkOrders, values: { status }, where: { id } });
      if (result.changes === 0) throw new NotFoundError(`Work order ${id} not found`);
    } catch (e) {
      if (e instanceof NotFoundError) throw e;
      console.error("WorkOrderService.updateStatus error:", e);
      throw new DatabaseError("Failed to update work order status");
    }
  }

  async findAll(limit = 20, after?: { id: number }, search?: string): Promise<PaginatedResult<WorkOrder>> {
    try {
      limit = Math.min(limit, WorkOrderService.paginationMaximum);

      const whereRaw = search ? `name LIKE ? COLLATE NOCASE` : undefined;
      const params = search ? [`%${search}%`] : [];

      const results = await db.select<WorkOrder>({
        table: Tables.WorkOrders,
        whereRaw,
        params,
        orderByRaw: `CASE WHEN status = '${WorkOrderStatus.OPEN}' THEN 0 ELSE 1 END, id ASC`,
        limit: limit + 1,
        after: after ? { id: after.id } : undefined,
      });

      const hasMore = results.length > limit;
      const data = hasMore ? results.slice(0, limit) : results;
      const nextCursor = hasMore ? { id: data[data.length - 1].id } : undefined;

      return { data, limit, hasMore, nextCursor };
    } catch (e) {
      console.error("WorkOrderService.findAll error:", e);
      throw new DatabaseError("Failed to fetch work orders");
    }
  }

  async findById(id: number): Promise<WorkOrder> {
    if (!id) throw new ValidationError(WorkOrderService.errors.idRequired);

    try {
      const workOrder = await db.selectOne<Pick<WorkOrder, "id" | "name" | "status">>({
        table: Tables.WorkOrders,
        where: { id },
      });

      if (!workOrder) throw new NotFoundError(`Work order ${id} not found`);

      const base = Tables.WorkOrderAssignees;

      const assignees = await db.join<User>({
        base,
        joins: [
          {
            table: Tables.Users,
            alias: "u",
            on: `u.id = ${base}.user_id`,
            type: JoinType.Left,
          },
        ],
        columns: "u.*",
        where: { [`${base}.work_order_id`]: id },
      });

      return { ...workOrder, assignees };
    } catch (e) {
      if (e instanceof NotFoundError) throw e;
      console.error("WorkOrderService.findById error:", e);
      throw new DatabaseError("Failed to fetch work order");
    }
  }

  async delete(id: number): Promise<void> {
    if (!id) throw new ValidationError(WorkOrderService.errors.idRequired);

    try {
      // Delete assignees first
      await db.delete({
        table: Tables.WorkOrderAssignees,
        where: { work_order_id: id },
      });

      // Delete the work order itself
      const result = await db.delete({
        table: Tables.WorkOrders,
        where: { id },
      });

      if (result.changes === 0) {
        throw new NotFoundError(`Work order ${id} not found`);
      }
    } catch (err) {
      if (err instanceof NotFoundError) throw err;
      console.error("WorkOrderService.delete error:", err);
      throw new DatabaseError("Failed to delete work order");
    }
  }
}
