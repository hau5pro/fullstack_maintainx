import express from "express";

import userRoutes from "./modules/users/user.routes";
import { errorMiddleware } from "./modules/shared/middleware/error.middleware";
import workOrderRoutes from "./modules/work-orders/work-order.routes";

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

  app.use('/api/users', userRoutes);
  app.use('/api/workorders', workOrderRoutes);

  app.use("/api", router);
  app.use(errorMiddleware);

  return app;
}
