import { Router } from "express";
import { WorkOrderController } from "./work-order.controller";
import s from "../../s";

const router = Router();
const controller = new WorkOrderController();

router.post("/", s, controller.create.bind(controller));
router.put("/:id", controller.updateStatus.bind(controller));
router.get("/", controller.list.bind(controller));
router.get("/:id", controller.getById.bind(controller));

export default router;
