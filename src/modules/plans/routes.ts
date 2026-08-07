import { Router } from "express";
import { planService, createPlanSchema, updatePlanSchema } from "./service.js";
import { requireApiKey } from "../../middleware/auth.js";

export const planRoutes = Router();

planRoutes.get("/", async (_req, res, next) => {
  try {
    const plans = await planService.list();
    res.json({ data: plans });
  } catch (err) { next(err); }
});

planRoutes.get("/:id", async (req, res, next) => {
  try {
    const plan = await planService.getById(req.params.id as string);
    res.json({ data: plan });
  } catch (err) { next(err); }
});

planRoutes.post("/", requireApiKey, async (req, res, next) => {
  try {
    const data = createPlanSchema.parse(req.body);
    const plan = await planService.create(data);
    res.status(201).json({ data: plan });
  } catch (err) { next(err); }
});

planRoutes.patch("/:id", requireApiKey, async (req, res, next) => {
  try {
    const data = updatePlanSchema.parse(req.body);
    const plan = await planService.update(req.params.id as string, data);
    res.json({ data: plan });
  } catch (err) { next(err); }
});

planRoutes.delete("/:id", requireApiKey, async (req, res, next) => {
  try {
    const plan = await planService.deactivate(req.params.id as string);
    res.json({ data: plan });
  } catch (err) { next(err); }
});
