import Stripe from "stripe";
import { prisma } from "../../shared/prisma.js";
import { env } from "../../config/env.js";
import { logger } from "../../shared/logger.js";

const MAX_ATTEMPTS = 3;
const stripe = new Stripe(env.STRIPE_SECRET_KEY);

export const dunningService = {
  async process(invoiceId: string): Promise<"paid" | "failed" | "suspended"> {
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { subscription: true, paymentAttempts: true },
    });

    if (!invoice) {
      logger.warn({ invoiceId }, "Dunning: invoice not found");
      return "failed";
    }

    if (invoice.status === "PAID" || invoice.subscription.status === "CANCELED") {
      return "paid";
    }

    const attemptNumber = invoice.paymentAttempts.length + 1;

    if (attemptNumber > MAX_ATTEMPTS) {
      await prisma.subscription.update({
        where: { id: invoice.subscriptionId },
        data: { status: "SUSPENDED" },
      });
      await prisma.invoice.update({
        where: { id: invoiceId },
        data: { status: "VOID" },
      });
      logger.warn({ invoiceId, subscriptionId: invoice.subscriptionId }, "Dunning: max attempts reached, suspended");
      return "suspended";
    }

    try {
      if (invoice.stripeInvoiceId) {
        await stripe.invoices.pay(invoice.stripeInvoiceId);
      }

      await prisma.paymentAttempt.create({
        data: {
          invoiceId,
          attemptNumber,
          status: "SUCCESS",
        },
      });
      await prisma.invoice.update({
        where: { id: invoiceId },
        data: { status: "PAID", paidAt: new Date() },
      });

      logger.info({ invoiceId, attemptNumber }, "Dunning: payment succeeded");
      return "paid";
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Unknown error";

      await prisma.paymentAttempt.create({
        data: {
          invoiceId,
          attemptNumber,
          status: "FAILED",
          failureReason: reason,
        },
      });

      logger.warn({ invoiceId, attemptNumber, reason }, "Dunning: payment attempt failed");
      return "failed";
    }
  },
};
