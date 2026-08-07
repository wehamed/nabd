import { Router } from "express";
import { webhookService } from "./service.js";
import { logger } from "../../shared/logger.js";

export const webhookRoutes = Router();

webhookRoutes.post("/stripe", async (req, res, next) => {
  try {
    const signature = req.headers["stripe-signature"] as string;
    if (!signature) {
      res.status(400).json({ error: { message: "Missing stripe-signature header" } });
      return;
    }

    const rawBody = (req as any).rawBody;
    if (!rawBody) {
      res.status(400).json({ error: { message: "Missing raw body" } });
      return;
    }

    const event = webhookService.constructEvent(rawBody, signature);
    await webhookService.handle(event);
    res.json({ received: true });
  } catch (err) {
    logger.error({ err: err instanceof Error ? err.message : "Unknown" }, "Webhook signature verification failed");
    res.status(400).json({ error: { message: "Webhook verification failed" } });
  }
});
