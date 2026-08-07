import type Stripe from "stripe";

export type SubscriptionStatus = "ACTIVE" | "TRIALING" | "PAST_DUE" | "CANCELED" | "SUSPENDED";
export type InvoiceStatus = "DUE" | "PAID" | "VOID";
export type PaymentAttemptStatus = "SUCCESS" | "FAILED";
export type BillingInterval = "MONTH" | "YEAR";
export type StripeEvent = Stripe.Event;
