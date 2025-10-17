import { User } from "./user.model";
import { DatabaseError, NotFoundError } from "../shared/errors";
import { db, SortOrder } from "../../db/orm";
import { Tables } from "../../db/tables";
import { PaginatedResult } from "../shared/types/pagination";

export class UserService {

  private readonly paginationMaximum = 20;

  async findAll(limit = 20, afterId?: number): Promise<PaginatedResult<User, number>> {
    try {
      const users = await db.select<User>(
        Tables.Users,
        {},
        {
          orderBy: "id",
          direction: SortOrder.Ascending,
          limit: limit + 1,
          after: afterId ? { id: afterId } : undefined,
        }
      );

      if (!users.length) {
        throw new NotFoundError("No users found");
      }

      const hasMore = users.length > limit;
      const data = hasMore ? users.slice(0, limit) : users;

      const nextCursor = hasMore ? data[data.length - 1].id : undefined;

      return { data, limit, hasMore, nextCursor };
    } catch (err) {
      if (err instanceof NotFoundError) throw err;
      console.error("UserService.findAll failed:", err);
      throw new DatabaseError("Failed to fetch users");
    }
  }
}
