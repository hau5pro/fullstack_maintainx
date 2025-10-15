import { Request, Response, NextFunction } from "express";

/**
 * Wraps async route handlers so that any thrown or rejected error
 * is automatically passed to next() for centralized error handling.
 */
export function asyncHandler<
  T extends (req: Request, res: Response, next: NextFunction) => Promise<any>
>(fn: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
