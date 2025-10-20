import { DatabaseError, NotFoundError } from "../shared/errors";
import { PaginatedResult, User } from "@shared";
import { SortOrder, db } from "../../db/orm";

import { Tables } from "../../db/tables";

export class UserService {
  private readonly paginationMaximum = 20;

  async findAll(
    limit = 20,
    afterId?: number,
    search?: string,
    excludeIds: number[] = []
  ): Promise<PaginatedResult<User, number>> {
    try {
      const whereClauses: string[] = [];
      const params: any[] = [];

      if (search && search.trim().length > 0) {
        whereClauses.push(`name LIKE ?`);
        params.push(`%${search.trim()}%`);
      }

      if (excludeIds.length > 0) {
        const placeholders = excludeIds.map(() => "?").join(",");
        whereClauses.push(`id NOT IN (${placeholders})`);
        params.push(...excludeIds);
      }

      const whereRaw = whereClauses.length > 0 ? whereClauses.join(" AND ") : undefined;

      const users = await db.select<User>({
        table: Tables.Users,
        orderBy: "id",
        direction: SortOrder.Ascending,
        limit: limit + 1,
        after: afterId ? { id: afterId } : undefined,
        whereRaw,
        params,
      });

      const hasMore = users.length > limit;
      const data = hasMore ? users.slice(0, limit) : users;
      const nextCursor = hasMore ? data[data.length - 1].id : undefined;

      return { data, limit, hasMore, nextCursor };
    } catch (err) {
      console.error("UserService.findAll failed:", err);
      throw new DatabaseError("Failed to fetch users");
    }
  }

  async findUnassignedToOpenWorkOrders(limit = 20, afterId?: number): Promise<PaginatedResult<User, number>> {
    try {
      const results = await db.select<User>({
        table: Tables.Users,
        whereRaw: `
        NOT EXISTS (
          SELECT 1
          FROM ${Tables.WorkOrderAssignees} wa
          JOIN ${Tables.WorkOrders} wo ON wo.id = wa.work_order_id
          WHERE wa.user_id = ${Tables.Users}.id
            AND wo.status = 'OPEN'
        )
      `,
        orderBy: `${Tables.Users}.id`,
        direction: SortOrder.Ascending,
        limit: limit + 1,
        after: afterId ? { id: afterId } : undefined,
      });

      const hasMore = results.length > limit;
      const data = hasMore ? results.slice(0, limit) : results;
      const nextCursor = hasMore ? data[data.length - 1].id : undefined;

      return { data, limit, hasMore, nextCursor };
    } catch (err) {
      console.error("UserService.findUnassignedToOpenWorkOrders error:", err);
      throw new DatabaseError("Failed to fetch unassigned users");
    }
  }
}
