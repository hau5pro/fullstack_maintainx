import { Router } from "express";
import { WorkOrderController } from "./work-order.controller";
import s from "../../s";
import { asyncHandler } from "../shared/utils/async-handler";

const router = Router();
const controller = new WorkOrderController();

router.post("/", s, asyncHandler(controller.create.bind(controller)));
router.put("/:id", asyncHandler(controller.updateStatus.bind(controller)));
router.get("/", asyncHandler(controller.list.bind(controller)));
router.get("/:id", asyncHandler(controller.getById.bind(controller)));

export default router;
