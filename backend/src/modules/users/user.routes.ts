import { Router } from "express";
import { UserController } from "./user.controller";
import { asyncHandler } from "../shared/utils/asyncHandler";

const router = Router();
const controller = new UserController();

router.get("/", asyncHandler(controller.list.bind(controller)));

export default router;
