import { Router } from "express";
import { z } from "zod";
import { programService, createProgramSchema, createVideoSchema, createNutritionPlanSchema } from "./service.js";
import { authenticate, requireRole } from "../../middleware/jwt.js";
import { prisma } from "../../shared/prisma.js";

export const programRoutes = Router();
export const clientProgramRoutes = Router();

programRoutes.use(authenticate);

programRoutes.get("/", requireRole("COACH"), async (req, res, next) => {
  try {
    const programs = await programService.list(req.user!.userId);
    res.json({ data: programs });
  } catch (err) { next(err); }
});

programRoutes.get("/:id", requireRole("COACH"), async (req, res, next) => {
  try {
    const program = await programService.getById(req.params.id as string);
    res.json({ data: program });
  } catch (err) { next(err); }
});

programRoutes.post("/", requireRole("COACH"), async (req, res, next) => {
  try {
    const data = createProgramSchema.parse(req.body);
    const program = await programService.create(req.user!.userId, data);
    res.status(201).json({ data: program });
  } catch (err) { next(err); }
});

programRoutes.put("/:id", requireRole("COACH"), async (req, res, next) => {
  try {
    const data = createProgramSchema.parse(req.body);
    const program = await programService.update(req.params.id as string, req.user!.userId, data);
    res.json({ data: program });
  } catch (err) { next(err); }
});

programRoutes.delete("/:id", requireRole("COACH"), async (req, res, next) => {
  try {
    await programService.delete(req.params.id as string, req.user!.userId);
    res.status(204).end();
  } catch (err) { next(err); }
});

programRoutes.post("/:id/videos", requireRole("COACH"), async (req, res, next) => {
  try {
    const data = createVideoSchema.parse(req.body);
    const video = await programService.addVideo(req.params.id as string, data);
    res.status(201).json({ data: video });
  } catch (err) { next(err); }
});

programRoutes.delete("/:programId/videos/:videoId", requireRole("COACH"), async (req, res, next) => {
  try {
    await programService.removeVideo(req.params.videoId as string);
    res.status(204).end();
  } catch (err) { next(err); }
});

programRoutes.post("/:id/nutrition", requireRole("COACH"), async (req, res, next) => {
  try {
    const data = createNutritionPlanSchema.parse(req.body);
    const nutrition = await programService.addNutritionPlan(req.params.id as string, data);
    res.status(201).json({ data: nutrition });
  } catch (err) { next(err); }
});

programRoutes.delete("/:programId/nutrition/:nutritionId", requireRole("COACH"), async (req, res, next) => {
  try {
    await programService.removeNutritionPlan(req.params.nutritionId as string);
    res.status(204).end();
  } catch (err) { next(err); }
});

programRoutes.get("/coach/clients", requireRole("COACH"), async (req, res, next) => {
  try {
    const clients = await programService.getCoachClients(req.user!.userId);
    res.json({ data: clients });
  } catch (err) { next(err); }
});

clientProgramRoutes.get("/", authenticate, requireRole("CLIENT"), async (req, res, next) => {
  try {
    const sub = await prisma.subscription.findFirst({
      where: { userId: req.user!.userId, status: "ACTIVE" },
    });
    if (!sub) {
      res.json({ data: [], subscription: null });
      return;
    }
    const programs = await programService.getAvailablePrograms();
    res.json({ data: programs, subscription: { status: sub.status, currentPeriodEnd: sub.currentPeriodEnd } });
  } catch (err) { next(err); }
});

clientProgramRoutes.get("/:id", authenticate, requireRole("CLIENT"), async (req, res, next) => {
  try {
    const sub = await prisma.subscription.findFirst({
      where: { userId: req.user!.userId, status: "ACTIVE" },
    });
    if (!sub) {
      res.status(403).json({ error: { message: "Subscription required", code: "SUBSCRIPTION_REQUIRED" } });
      return;
    }
    const program = await programService.getById(req.params.id as string);
    res.json({ data: program });
  } catch (err) { next(err); }
});
