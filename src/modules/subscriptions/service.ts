import { z } from "zod";
import Stripe from "stripe";
import { prisma } from "../../shared/prisma.js";
import { env } from "../../config/env.js";
import { NotFoundError, ValidationError } from "../../shared/errors.js";
import { logger } from "../../shared/logger.js";

type StripeSub = Stripe.Subscription & { current_period_start: number; current_period_end: number };

const stripe = new Stripe(env.STRIPE_SECRET_KEY);

export const createSubSchema = z.object({
  planId: z.string(),
  userId: z.string(),
  email: z.string().email(),
});

function toSubStatus(stripeStatus: string): "ACTIVE" | "TRIALING" | "PAST_DUE" | "CANCELED" {
  switch (stripeStatus) {
    case "active": return "ACTIVE";
    case "trialing": return "TRIALING";
    case "past_due": return "PAST_DUE";
    default: return "ACTIVE";
  }
}

export const subscriptionService = {
  async getById(id: string) {
    const sub = await prisma.subscription.findUnique({
      where: { id },
      include: { plan: true, user: true },
    });
    if (!sub) throw new NotFoundError("Subscription");
    return sub;
  },

  async listByUser(userId: string) {
    return prisma.subscription.findMany({
      where: { userId },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
    });
  },

  async create(data: z.infer<typeof createSubSchema>) {
    const plan = await prisma.plan.findUnique({ where: { id: data.planId } });
    if (!plan || !plan.active) throw new NotFoundError("Plan");

    let user = await prisma.user.findUnique({ where: { id: data.userId } });
    if (!user) {
      const customer = await stripe.customers.create({ email: data.email });
      user = await prisma.user.create({
        data: { id: data.userId, email: data.email, stripeCustomerId: customer.id },
      });
      logger.info({ userId: user.id, stripeCustomerId: customer.id }, "User created with Stripe customer");
    }

    const session = await stripe.checkout.sessions.create({
      customer: user.stripeCustomerId!,
      mode: "subscription",
      metadata: { userId: user.id, planId: plan.id },
      line_items: [{
        price_data: {
          currency: plan.currency,
          product_data: { name: plan.name },
          unit_amount: plan.amount,
          recurring: { interval: plan.interval === "MONTH" ? "month" : "year" },
        },
        quantity: 1,
      }],
      subscription_data: { trial_period_days: plan.trialDays || undefined },
      success_url: `${env.FRONTEND_URL}/subscriptions/${user.id}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.FRONTEND_URL}/subscriptions/${user.id}/cancel`,
    });

    logger.info({ sessionId: session.id, planId: plan.id }, "Checkout session created");
    return { url: session.url, sessionId: session.id };
  },

  async cancel(id: string) {
    const sub = await this.getById(id);
    if (sub.status === "CANCELED" || sub.status === "SUSPENDED") {
      throw new ValidationError("Subscription is already canceled or suspended");
    }

    if (sub.stripeSubId) {
      await stripe.subscriptions.cancel(sub.stripeSubId);
    }

    const updated = await prisma.subscription.update({
      where: { id },
      data: { status: "CANCELED", canceledAt: new Date() },
    });

    logger.info({ subscriptionId: id }, "Subscription canceled");
    return updated;
  },

  async syncFromStripe(stripeSubId: string) {
    const resp = await stripe.subscriptions.retrieve(stripeSubId);
    const stripeSub = resp as unknown as StripeSub;
    const status = toSubStatus(stripeSub.status);

    await prisma.subscription.update({
      where: { stripeSubId },
      data: {
        status,
        currentPeriodStart: new Date(stripeSub.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSub.current_period_end * 1000),
        trialEnd: stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000) : null,
      },
    });

    logger.info({ stripeSubId, status }, "Subscription synced from Stripe");
  },
};
