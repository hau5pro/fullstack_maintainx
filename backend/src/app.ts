import express from "express";
import { sql } from "./db";
import s from "./s";
import { IUser, IWorkOrder } from "./typings";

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

    let workOrderId: number;
    try {
      const [result] = await sql<{ id: number }>(`INSERT INTO work_orders (name) VALUES(?) RETURNING id;`, name);
      workOrderId = result?.id;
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
    const newStatus = req.body.status;

    if (!workOrderId || !["OPEN", "CLOSED"].includes(newStatus)) {
      res.sendStatus(400);
      return;
    }

    try {
      await sql(`
        -- TODO: Update the status of an existing work order.
      `);
    } catch (e) {
      console.error("DB error occurred:", e);
      throw new Error();
    }

    res.json({});
  });

  router.get("/workorders", async (req, res) => {
    let workOrders;
    try {
      workOrders = await sql<IWorkOrder>(`
        SELECT id, name, status
        FROM work_orders
        ORDER BY id;
      `);
    } catch (e) {
      console.error("DB error occurred:", e);
      throw new Error();
    }

    res.json({ workOrders });
  });

  router.get("/workorders/:id", async (req, res) => {
    const workOrderId = Number(req.params.id);
    if (!workOrderId) {
      res.sendStatus(400);
      return;
    }

    const workOrderResponsePromise = sql<Pick<IWorkOrder, "name" | "status">>(
      `
      SELECT name, status
      FROM work_orders
      WHERE id = ?;
    `,
      workOrderId
    );
    const assigneesResponsePromise = sql<IUser>(
      `
      SELECT u.*
      FROM work_order_assignees woa
      LEFT JOIN users u
      ON u.id = woa.user_id
      WHERE woa.work_order_id = ?;
    `,
      workOrderId
    );

    const workOrderResponse = await workOrderResponsePromise;
    if (!workOrderResponse.length) {
      res.sendStatus(404);
      return;
    }

    const workOrder = workOrderResponse[0];
    const assignees = await assigneesResponsePromise;

    res.json({
      workOrder: {
        ...workOrder,
        assignees,
      },
    });
  });

  router.get("/users", async (req, res) => {
    let users = [];

    try {
      users = await sql<IUser>(`
        SELECT u.*
        FROM users u;
      `);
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
