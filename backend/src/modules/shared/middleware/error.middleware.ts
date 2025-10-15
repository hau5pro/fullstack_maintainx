import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors";

export function errorMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  console.error("Unhandled error:", err);
  res.status(500).json({
    error: err instanceof Error ? err.message || "Unknown error" : "Internal server error",
  });
}
