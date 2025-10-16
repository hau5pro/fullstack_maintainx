
import { User } from "./user.model";
import { DatabaseError, NotFoundError } from "../shared/errors";
import { db, SortOrder } from "../../db/orm";
import { Tables } from "../../db/tables";

export class UserService {
  async findAll(): Promise<User[]> {
    try {
      const users = await db.select<User>(Tables.Users, {}, { orderBy: "id", direction: SortOrder.Ascending });

      if (!users.length) {
        throw new NotFoundError("No users found");
      }

      return users;
    } catch (err) {
      if (err instanceof NotFoundError) throw err;
      console.error("UserService.findAll failed:", err);
      throw new DatabaseError("Failed to fetch users");
    }
  }
}
