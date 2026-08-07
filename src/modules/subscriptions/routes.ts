import { Router } from "express";
import { z } from "zod";
import Stripe from "stripe";
import { prisma } from "../../shared/prisma.js";
import { env } from "../../config/env.js";
import { authenticate } from "../../middleware/jwt.js";
import { AppError } from "../../shared/errors.js";
import { logger } from "../../shared/logger.js";

const stripe = new Stripe(env.STRIPE_SECRET_KEY);

export const subscriptionRoutes = Router();

subscriptionRoutes.post("/create-checkout-session", authenticate, async (req, res, next) => {
  try {
    const { priceId } = z.object({ priceId: z.string() }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) throw new AppError(404, "User not found", "NOT_FOUND");

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name || undefined,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      await prisma.user.update({ where: { id: user.id }, data: { stripeCustomerId: customer.id } });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      metadata: { userId: user.id },
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${env.FRONTEND_URL}/dashboard/client?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.FRONTEND_URL}/pricing`,
    });

    res.json({ data: { url: session.url, sessionId: session.id } });
  } catch (err) { next(err); }
});

subscriptionRoutes.get("/portal", authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user?.stripeCustomerId) throw new AppError(404, "No Stripe customer found", "NOT_FOUND");

    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${env.FRONTEND_URL}/dashboard/client`,
    });

    res.json({ data: { url: session.url } });
  } catch (err) { next(err); }
});

subscriptionRoutes.get("/my", authenticate, async (req, res, next) => {
  try {
    const sub = await prisma.subscription.findFirst({
      where: { userId: req.user!.userId },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
    });
    res.json({ data: sub });
  } catch (err) { next(err); }
});
