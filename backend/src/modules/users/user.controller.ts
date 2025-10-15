import { Request, Response } from "express";
import { UserService } from "./user.service";

const service = new UserService();

export class UserController {
  async list(_: Request, res: Response) {
    const users = await service.findAll();

    res.json({ users });
  }
}
