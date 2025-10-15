import { Request, Response, NextFunction } from "express";
import { UserService } from "./user.service";

const service = new UserService();

export class UserController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const users = await service.findAll();
      res.json({ users });
    } catch (err) {
      next(err);
    }
  }
}
