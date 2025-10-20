import { Request, Response } from "express";

import { UserService } from "./user.service";

export class UserController {
  constructor(private userService = new UserService()) {}

  async list(req: Request, res: Response) {
    // NOTE:
    // In a production environment, request query and body parameters should be
    // validated using a proper schema or validation layer before use.
    // This implementation performs only minimal manual parsing to comply with
    // the assignment restriction against adding extra dependencies.
    const limit = Number(req.query.limit) || 20;
    const afterId = req.query.afterId ? Number(req.query.afterId) : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
    const excludeIds =
      typeof req.query.exclude === "string" ? req.query.exclude.split(",").map((id) => Number(id)) : [];

    const result = await this.userService.findAll(limit, afterId, search, excludeIds);

    res.json(result);
  }

  // Fetch users unassigned to OPEN work orders
  async unassigned(req: Request, res: Response) {
    const limit = Number(req.query.limit) || 20;
    const afterId = req.query.afterId ? Number(req.query.afterId) : undefined;

    const result = await this.userService.findUnassignedToOpenWorkOrders(limit, afterId);

    res.json(result);
  }
}
