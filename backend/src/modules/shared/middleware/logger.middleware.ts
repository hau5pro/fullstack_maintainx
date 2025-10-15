import { Request, Response, NextFunction } from "express";
import { DateUtils } from "../utils/date-utils";

export function loggerMiddleware(req: Request, res: Response, next: NextFunction) {
  res.on("finish", () => {
    const method = req.method.padStart(7, " ");
    const status = res.statusCode;
    const path = req.originalUrl;
    console.info(`[${DateUtils.timestamp()}] [${method}] ${path} - ${status}`);
  });

  next();
}
