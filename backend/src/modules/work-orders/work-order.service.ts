import { db, JoinType, SortOrder } from "../../db/orm";
import { WorkOrder, WorkOrderStatus } from "./work-order.model";
import { User } from "../users/user.model";
import { ValidationError, NotFoundError, DatabaseError } from "../shared/errors";
import { Tables } from "../../db/tables";
import { PaginatedResult } from "../shared/types/pagination";

export class WorkOrderService {
  static readonly paginationMaximum = 20;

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

  async findAll(limit = 20, after?: { statusRank: 0 | 1; id: number }): Promise<PaginatedResult<WorkOrder>> {
    try {
      limit = Math.min(limit, WorkOrderService.paginationMaximum);

      let results: WorkOrder[] = [];

      // Using a two-phase approach here since translating this composite cursor logic directly
      // into the ORM layer would add unnecessary complexity for this project’s scope.
      // While this may trigger a second query occasionally, the performance impact is negligible
      // especially at large data scales (millions of rows).

      // Phase 1: fetch OPENs
      if (!after || after.statusRank === 0) {
        const openFilter = after ? { status: WorkOrderStatus.OPEN, id: { $gt: after.id } } : { status: WorkOrderStatus.OPEN };

        const open = await db.select<WorkOrder>(Tables.WorkOrders, openFilter, {
          orderBy: "id",
          direction: SortOrder.Ascending,
          limit: limit + 1,
        });

        results = [...open];

        // If still room left and fewer than limit results, fall through to CLOSEDs
        if (results.length <= limit) {
          const remaining = limit + 1 - results.length;
          const closed = await db.select<WorkOrder>(
            Tables.WorkOrders,
            { status: WorkOrderStatus.CLOSED },
            {
              orderBy: "id",
              direction: SortOrder.Ascending,
              limit: remaining,
            }
          );
          results.push(...closed);
        }
      }

      // Phase 2: fetch CLOSEDs only
      else if (after.statusRank === 1) {
        const closed = await db.select<WorkOrder>(
          Tables.WorkOrders,
          { status: WorkOrderStatus.CLOSED, id: { $gt: after.id } },
          {
            orderBy: "id",
            direction: SortOrder.Ascending,
            limit: limit + 1,
          }
        );
        results = closed;
      }

      const hasMore = results.length > limit;
      const data = hasMore ? results.slice(0, limit) : results;

      const nextCursor = hasMore
        ? {
            statusRank: data[data.length - 1].status === WorkOrderStatus.OPEN ? 0 : 1,
            id: data[data.length - 1].id,
          }
        : undefined;

      return { data, limit, hasMore, nextCursor };
    } catch (e) {
      console.error("WorkOrderService.findAll error:", e);
      throw new DatabaseError("Failed to fetch work orders");
    }
  }

  async findById(id: number): Promise<WorkOrder> {
    if (!id) throw new ValidationError("Work order ID is required");

    try {
      const workOrder = await db.selectOne<Pick<WorkOrder, "id" | "name" | "status">>(Tables.WorkOrders, { id });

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
