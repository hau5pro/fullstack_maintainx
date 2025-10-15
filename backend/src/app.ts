import express from "express";

import userRoutes from "./modules/users/user.routes";
import { errorMiddleware } from "./modules/shared/middleware/error.middleware";
import workOrderRoutes from "./modules/work-orders/work-order.routes";
import { loggerMiddleware } from "./modules/shared/middleware/logger.middleware";

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(loggerMiddleware);

  app.use("/api/users", userRoutes);
  app.use("/api/workorders", workOrderRoutes);

  app.use(errorMiddleware);

  return app;
}
