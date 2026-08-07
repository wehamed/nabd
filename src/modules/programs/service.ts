import { z } from "zod";
import { prisma } from "../../shared/prisma.js";
import { NotFoundError } from "../../shared/errors.js";
import { logger } from "../../shared/logger.js";

export const createProgramSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
});

export const createVideoSchema = z.object({
  title: z.string().min(1).max(200),
  videoUrl: z.string().url(),
  thumbnailUrl: z.string().url().optional(),
  order: z.number().int().min(0).default(0),
});

export const createNutritionPlanSchema = z.object({
  title: z.string().min(1).max(200),
  pdfUrl: z.string().url(),
});

export const programService = {
  async list(coachId?: string) {
    const where = coachId ? { coachId } : {};
    return prisma.program.findMany({
      where,
      include: { _count: { select: { videos: true, nutritionPlans: true } } },
      orderBy: { createdAt: "desc" },
    });
  },

  async getById(id: string) {
    const program = await prisma.program.findUnique({
      where: { id },
      include: { videos: { orderBy: { order: "asc" } }, nutritionPlans: true, coach: { select: { id: true, name: true } } },
    });
    if (!program) throw new NotFoundError("Program");
    return program;
  },

  async create(coachId: string, data: z.infer<typeof createProgramSchema>) {
    const program = await prisma.program.create({
      data: { ...data, coachId },
    });
    logger.info({ programId: program.id, coachId }, "Program created");
    return program;
  },

  async update(id: string, coachId: string, data: z.infer<typeof createProgramSchema>) {
    await this.getById(id);
    const program = await prisma.program.update({
      where: { id },
      data,
    });
    return program;
  },

  async delete(id: string, coachId: string) {
    const program = await this.getById(id);
    if (program.coachId !== coachId) {
      throw new NotFoundError("Program");
    }
    await prisma.program.delete({ where: { id } });
    logger.info({ programId: id }, "Program deleted");
  },

  async addVideo(programId: string, data: z.infer<typeof createVideoSchema>) {
    const program = await prisma.program.findUnique({ where: { id: programId } });
    if (!program) throw new NotFoundError("Program");
    const video = await prisma.video.create({ data: { ...data, programId } });
    logger.info({ videoId: video.id, programId }, "Video added");
    return video;
  },

  async removeVideo(videoId: string) {
    const video = await prisma.video.findUnique({ where: { id: videoId } });
    if (!video) throw new NotFoundError("Video");
    await prisma.video.delete({ where: { id: videoId } });
    logger.info({ videoId }, "Video removed");
  },

  async addNutritionPlan(programId: string, data: z.infer<typeof createNutritionPlanSchema>) {
    const program = await prisma.program.findUnique({ where: { id: programId } });
    if (!program) throw new NotFoundError("Program");
    const nutrition = await prisma.nutritionPlan.create({ data: { ...data, programId } });
    logger.info({ nutritionId: nutrition.id, programId }, "Nutrition plan added");
    return nutrition;
  },

  async removeNutritionPlan(nutritionId: string) {
    const nutrition = await prisma.nutritionPlan.findUnique({ where: { id: nutritionId } });
    if (!nutrition) throw new NotFoundError("NutritionPlan");
    await prisma.nutritionPlan.delete({ where: { id: nutritionId } });
    logger.info({ nutritionId }, "Nutrition plan removed");
  },

  async getCoachClients(coachId: string) {
    const programs = await prisma.program.findMany({
      where: { coachId },
      select: { id: true },
    });
    const programIds = programs.map((p) => p.id);
    return prisma.user.findMany({
      where: { role: "CLIENT" },
      include: {
        subscriptions: {
          where: { status: "ACTIVE" },
          include: { plan: true },
        },
      },
    });
  },

  async getAvailablePrograms() {
    return prisma.program.findMany({
      include: {
        videos: { orderBy: { order: "asc" }, select: { id: true, title: true, order: true } },
        nutritionPlans: { select: { id: true, title: true } },
        coach: { select: { name: true } },
        _count: { select: { videos: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  },
};
