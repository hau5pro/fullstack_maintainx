import { Request, Response } from "express";
import { UserService } from "./user.service";

export class UserController {

  constructor(private userService = new UserService()) {}

  async list(_: Request, res: Response) {
    const users = await this.userService.findAll();

    res.json({ users });
  }
}
