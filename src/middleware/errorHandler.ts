import type { Request, Response, NextFunction } from "express";
import { AppError } from "../shared/errors.js";
import { logger } from "../shared/logger.js";
import { ZodError } from "zod";

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: { message: err.message, code: err.code } });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({ error: { message: "Validation failed", details: err.issues } });
    return;
  }

  logger.error({ requestId: req.requestId, err: err.message }, "Unhandled error");
  res.status(500).json({ error: { message: "Internal server error" } });
}
