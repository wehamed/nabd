import { prisma } from "../../shared/prisma.js";
import { NotFoundError } from "../../shared/errors.js";
import { logger } from "../../shared/logger.js";

export const invoiceService = {
  async getById(id: string) {
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { subscription: { include: { plan: true } } },
    });
    if (!invoice) throw new NotFoundError("Invoice");
    return invoice;
  },

  async listByUser(userId: string) {
    return prisma.invoice.findMany({
      where: { userId },
      include: { subscription: { include: { plan: true } } },
      orderBy: { createdAt: "desc" },
    });
  },

  async listBySubscription(subscriptionId: string) {
    return prisma.invoice.findMany({
      where: { subscriptionId },
      orderBy: { createdAt: "desc" },
    });
  },

  async getPdf(id: string) {
    const invoice = await this.getById(id);
    if (!invoice.pdfUrl) throw new NotFoundError("Invoice PDF");
    return invoice.pdfUrl;
  },
};
