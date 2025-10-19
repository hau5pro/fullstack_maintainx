import { Router } from "express";
import { UserController } from "./user.controller";
import { asyncHandler } from "../shared/utils/async-handler";

const router = Router();
const controller = new UserController();

router.get("/", asyncHandler(controller.list.bind(controller)));
router.get("/productivity", asyncHandler(controller.unassigned.bind(controller)));

export default router;
