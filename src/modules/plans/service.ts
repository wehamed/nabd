import { z } from "zod";
import { prisma } from "../../shared/prisma.js";
import { NotFoundError } from "../../shared/errors.js";
import { logger } from "../../shared/logger.js";

export const createPlanSchema = z.object({
  name: z.string().min(1).max(100),
  amount: z.number().int().positive(),
  currency: z.string().length(3).default("usd"),
  interval: z.enum(["MONTH", "YEAR"]),
  trialDays: z.number().int().min(0).default(0),
});

export const updatePlanSchema = createPlanSchema.partial();

export const planService = {
  async list() {
    return prisma.plan.findMany({ where: { active: true }, orderBy: { createdAt: "desc" } });
  },

  async getById(id: string) {
    const plan = await prisma.plan.findUnique({ where: { id } });
    if (!plan) throw new NotFoundError("Plan");
    return plan;
  },

  async create(data: z.infer<typeof createPlanSchema>) {
    const plan = await prisma.plan.create({ data });
    logger.info({ planId: plan.id, name: plan.name }, "Plan created");
    return plan;
  },

  async update(id: string, data: z.infer<typeof updatePlanSchema>) {
    await this.getById(id);
    const plan = await prisma.plan.update({ where: { id }, data });
    logger.info({ planId: id }, "Plan updated");
    return plan;
  },

  async deactivate(id: string) {
    await this.getById(id);
    const plan = await prisma.plan.update({ where: { id }, data: { active: false } });
    logger.info({ planId: id }, "Plan deactivated");
    return plan;
  },
};
