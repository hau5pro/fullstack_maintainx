import { db, JoinType, SortOrder } from "../../db/orm";
import { WorkOrder, WorkOrderStatus } from "./work-order.model";
import { User } from "../users/user.model";
import { ValidationError, NotFoundError, DatabaseError } from "../shared/errors";
import { Tables } from "../../db/tables";

export class WorkOrderService {
  async create(name: string): Promise<number> {
    if (!name?.trim()) throw new ValidationError("Work order name is required");

    try {
      const result = await db.insert(Tables.WorkOrders, { name: name.trim() });
      if (!result.lastID) throw new DatabaseError("Failed to create work order");
      return result.lastID;
    } catch (e) {
      console.error("WorkOrderService.create error:", e);
      throw new DatabaseError("Failed to create work order");
    }
  }

  async updateStatus(id: number, status: WorkOrderStatus): Promise<void> {
    if (!id) throw new ValidationError("Work order ID is required");
    if (!Object.values(WorkOrderStatus).includes(status)) {
      throw new ValidationError("Invalid status");
    }

    try {
      const result = await db.update(Tables.WorkOrders, { status }, { id });
      if (result.changes === 0) throw new NotFoundError(`Work order ${id} not found`);
    } catch (e) {
      if (e instanceof NotFoundError) throw e;
      console.error("WorkOrderService.updateStatus error:", e);
      throw new DatabaseError("Failed to update work order status");
    }
  }

  async findAll(): Promise<WorkOrder[]> {
    try {
      const workOrders = await db.select<WorkOrder>(
        Tables.WorkOrders,
        {},
        { orderBy: "CASE WHEN status = 'OPEN' THEN 0 ELSE 1 END, id", direction: SortOrder.Ascending }
      );
      return workOrders;
    } catch (e) {
      console.error("WorkOrderService.findAll error:", e);
      throw new DatabaseError("Failed to fetch work orders");
    }
  }

  async findById(id: number): Promise<WorkOrder> {
    if (!id) throw new ValidationError("Work order ID is required");

    try {
      const [workOrder] = await db.select<Pick<WorkOrder, "id" | "name" | "status">>(Tables.WorkOrders, { id });

      if (!workOrder) throw new NotFoundError(`Work order ${id} not found`);

      const base = Tables.WorkOrderAssignees;

      const assignees = await db.join<User>({
        base,
        join: {
          table: Tables.Users,
          alias: "u",
          on: `u.id = ${base}.user_id`,
          type: JoinType.Left,
        },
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
}
