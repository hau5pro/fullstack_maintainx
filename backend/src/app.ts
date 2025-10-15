import express from "express";

import s from "./s";

import { db, JoinType, SortOrder } from "./db/orm";
import { WorkOrder, WorkOrderStatus } from "./modules/work-orders/work-order.model";
import { User } from "./modules/users/user.model";

export function createApp() {
  const app = express();
  const router = express.Router();

  app.use((req, res, next) => {
    res.on("finish", () => {
      console.info(`[${req.method.padStart(7, " ")}] ${req.path} - ${res.statusCode}`);
    });
    next();
  });

  app.use(express.json());

  router.post("/workorders", s, async (req, res) => {
    const name = req.body.name?.trim();

    if (!name) {
      res.sendStatus(400);
      return;
    }

    let workOrderId: number | undefined;
    try {
      const result = await db.insert("work_orders", { name });
      workOrderId = result?.lastID;
    } catch (e) {
      console.error("DB error occurred:", e);
      throw new Error();
    }

    if (!workOrderId) {
      throw new Error();
    }

    res.json({
      id: workOrderId,
    });
  });

  router.put("/workorders/:id", async (req, res) => {
    const workOrderId = Number(req.params.id);
    const newStatus = req.body.status as WorkOrderStatus;

    // Basic validation
    if (!workOrderId || !Object.values(WorkOrderStatus).includes(newStatus)) {
      return res.sendStatus(400);
    }

    try {
      const result = await db.update("work_orders", { status: newStatus }, { id: workOrderId });

      // sqlite3’s .run() returns { changes, lastID }
      if (result.changes === 0) {
        return res.sendStatus(404); // no work order found
      }

      res.json({ id: workOrderId, status: newStatus });
    } catch (e) {
      console.error("DB error occurred:", e);
      res.sendStatus(500);
    }
  });

  router.get("/workorders", async (req, res) => {
    let workOrders;
    try {
      workOrders = await db.select<WorkOrder>("work_orders", {}, { orderBy: "id", direction: SortOrder.Ascending });
    } catch (e) {
      console.error("DB error occurred:", e);
      throw new Error();
    }

    res.json({ workOrders });
  });

  router.get("/workorders/:id", async (req, res) => {
    const workOrderId = Number(req.params.id);
    if (!workOrderId) return res.sendStatus(400);

    try {
      const [workOrder] = await db.select<Pick<WorkOrder, "name" | "status">>("work_orders", { id: workOrderId });

      if (!workOrder) return res.sendStatus(404);

      const assignees = await db.join<User>({
        base: "work_order_assignees",
        join: {
          table: "users",
          alias: "u",
          on: "u.id = work_order_assignees.user_id",
          type: JoinType.Left,
        },
        columns: "u.*",
        where: { "work_order_assignees.work_order_id": workOrderId },
      });

      res.json({
        workOrder: {
          ...workOrder,
          assignees,
        },
      });
    } catch (e) {
      console.error("DB error occurred:", e);
      res.sendStatus(500);
    }
  });

  router.get("/users", async (req, res) => {
    let users = [];

    try {
      users = await db.select<User>("users");
    } catch (e) {
      console.error("DB error occurred:", e);
      throw new Error();
    }

    res.json({ users });
  });

  app.use("/api", router);
  app.use(function serverErrorHandler(
    err: unknown,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) {
    res.status(500).send({
      error: err instanceof Error ? err.message || "Unknown error" : err,
    });
  });

  return app;
}
