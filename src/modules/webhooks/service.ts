import Stripe from "stripe";
import { prisma } from "../../shared/prisma.js";
import { env } from "../../config/env.js";
import { logger } from "../../shared/logger.js";
import { dunningQueue } from "../../jobs/queue.js";

type StripeSub = Stripe.Subscription & { current_period_start: number; current_period_end: number };

const stripe = new Stripe(env.STRIPE_SECRET_KEY);

async function ensureUser(stripeCustomerId: string): Promise<string> {
  const existing = await prisma.user.findFirst({ where: { stripeCustomerId } });
  if (existing) return existing.id;

  const customer = await stripe.customers.retrieve(stripeCustomerId);
  if (customer.deleted) throw new Error("Deleted Stripe customer");

  const user = await prisma.user.create({
    data: {
      email: customer.email ?? `customer_${stripeCustomerId}@placeholder.com`,
      stripeCustomerId,
    },
  });
  logger.info({ userId: user.id, stripeCustomerId }, "User auto-created from webhook");
  return user.id;
}

export const webhookService = {
  constructEvent(rawBody: string, signature: string) {
    return stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  },

  async handle(event: Stripe.Event) {
    logger.info({ eventId: event.id, type: event.type }, "Webhook received");

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const stripeSubId = session.subscription as string;
        const customerId = session.customer as string;
        const userId = session.metadata?.userId;
        const planId = session.metadata?.planId;

        if (!stripeSubId) {
          logger.warn({ eventId: event.id }, "No subscription in checkout session");
          return;
        }

        const existing = await prisma.subscription.findUnique({ where: { stripeSubId } });
        if (existing) return;

        const resolvedUserId = userId ?? await ensureUser(customerId);
        const resolvedPlanId = planId ?? (await prisma.plan.findFirst({ where: { active: true } }))?.id;

        if (!resolvedPlanId) {
          logger.warn({ eventId: event.id }, "No plan found for subscription");
          return;
        }

        const resp = await stripe.subscriptions.retrieve(stripeSubId);
        const stripeSub = resp as unknown as StripeSub;

        await prisma.subscription.create({
          data: {
            userId: resolvedUserId,
            planId: resolvedPlanId,
            stripeSubId,
            status: stripeSub.status === "trialing" ? "TRIALING" : "ACTIVE",
            currentPeriodStart: new Date(stripeSub.current_period_start * 1000),
            currentPeriodEnd: new Date(stripeSub.current_period_end * 1000),
            trialEnd: stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000) : null,
          },
        });

        logger.info({ stripeSubId, status: stripeSub.status }, "Subscription created from checkout");
        break;
      }

      case "invoice.payment_succeeded": {
        const inv = event.data.object as Stripe.Invoice & { subscription: string };
        const subId = inv.subscription;

        const sub = await prisma.subscription.findUnique({ where: { stripeSubId: subId } });
        if (!sub) {
          logger.warn({ stripeSubId: subId }, "Subscription not found for paid invoice");
          return;
        }

        await prisma.invoice.upsert({
          where: { stripeInvoiceId: inv.id },
          update: { status: "PAID", paidAt: new Date(), pdfUrl: inv.invoice_pdf },
          create: {
            subscriptionId: sub.id,
            userId: sub.userId,
            stripeInvoiceId: inv.id,
            amount: inv.total,
            currency: inv.currency,
            status: "PAID",
            dueDate: new Date((inv.due_date || inv.created) * 1000),
            paidAt: new Date(),
            pdfUrl: inv.invoice_pdf ?? null,
          },
        });

        if (inv.status === "paid") {
          const periodEnd = inv.lines?.data[0]?.period?.end;
          await prisma.subscription.update({
            where: { id: sub.id },
            data: {
              status: "ACTIVE",
              currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : undefined,
            },
          });
        }

        logger.info({ stripeInvoiceId: inv.id, amount: inv.total }, "Invoice payment succeeded");
        break;
      }

      case "invoice.payment_failed": {
        const fi = event.data.object as Stripe.Invoice & { subscription: string };
        const failedSubId = fi.subscription;

        const failedSub = await prisma.subscription.findUnique({ where: { stripeSubId: failedSubId } });
        if (!failedSub) {
          logger.warn({ stripeSubId: failedSubId }, "Subscription not found for failed invoice");
          return;
        }

        const dbInvoice = await prisma.invoice.upsert({
          where: { stripeInvoiceId: fi.id },
          update: {},
          create: {
            subscriptionId: failedSub.id,
            userId: failedSub.userId,
            stripeInvoiceId: fi.id,
            amount: fi.total,
            currency: fi.currency,
            status: "DUE",
            dueDate: new Date((fi.due_date || fi.created) * 1000),
          },
        });

        await prisma.subscription.update({
          where: { id: failedSub.id },
          data: { status: "PAST_DUE" },
        });

        await dunningQueue.add("process", { invoiceId: dbInvoice.id });
        logger.warn({ stripeInvoiceId: fi.id, subscriptionId: failedSub.id }, "Invoice failed, dunning queued");
        break;
      }

      case "customer.subscription.deleted": {
        const ds = event.data.object as Stripe.Subscription;
        await prisma.subscription.update({
          where: { stripeSubId: ds.id },
          data: { status: "CANCELED", canceledAt: new Date() },
        });
        logger.info({ stripeSubId: ds.id }, "Subscription canceled from Stripe");
        break;
      }

      default:
        logger.debug({ type: event.type }, "Unhandled webhook event");
    }
  },
};
