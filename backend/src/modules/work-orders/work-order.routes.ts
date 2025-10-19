import { Router } from "express";
import { WorkOrderController } from "./work-order.controller";
import { asyncHandler } from "../shared/utils/async-handler";
import s from "../../s";

const router = Router();
const controller = new WorkOrderController();

router.post("/", s, asyncHandler(controller.create.bind(controller)));
router.put("/:id", asyncHandler(controller.updateStatus.bind(controller)));
router.get("/", asyncHandler(controller.list.bind(controller)));
router.get("/:id", asyncHandler(controller.getById.bind(controller)));
router.delete("/:id", asyncHandler(controller.delete.bind(controller)));

export default router;
