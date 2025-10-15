import { Request, Response, NextFunction } from "express";

export function loggerMiddleware(req: Request, res: Response, next: NextFunction) {
  res.on("finish", () => {
    const method = req.method.padStart(7, " ");
    const status = res.statusCode;
    const path = req.originalUrl;
    console.info(`[${method}] ${path} - ${status}`);
  });

  next();
}
