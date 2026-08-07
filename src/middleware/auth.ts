import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";
import { AppError } from "../shared/errors.js";

export function requireApiKey(req: Request, _res: Response, next: NextFunction) {
  const apiKey = req.headers["x-api-key"] as string;
  if (!apiKey || apiKey !== env.INTERNAL_API_KEY) {
    return next(new AppError(401, "Invalid or missing API key", "UNAUTHORIZED"));
  }
  next();
}
