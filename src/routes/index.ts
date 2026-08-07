import { Router } from "express";
import { planRoutes } from "../modules/plans/routes.js";
import { subscriptionRoutes } from "../modules/subscriptions/routes.js";
import { billingRoutes } from "../modules/billing/routes.js";
import { webhookRoutes } from "../modules/webhooks/routes.js";
import { authRoutes } from "../modules/auth/routes.js";
import { programRoutes, clientProgramRoutes } from "../modules/programs/routes.js";

export const apiRoutes = Router();

apiRoutes.use("/auth", authRoutes);
apiRoutes.use("/plans", planRoutes);
apiRoutes.use("/subscriptions", subscriptionRoutes);
apiRoutes.use("/invoices", billingRoutes);
apiRoutes.use("/webhooks", webhookRoutes);
apiRoutes.use("/programs", programRoutes);
apiRoutes.use("/client/programs", clientProgramRoutes);
