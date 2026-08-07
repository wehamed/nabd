import { Router } from "express";
import { invoiceService } from "./service.js";
import { requireApiKey } from "../../middleware/auth.js";

export const billingRoutes = Router();

billingRoutes.get("/user/:userId", requireApiKey, async (req, res, next) => {
  try {
    const invoices = await invoiceService.listByUser(req.params.userId as string);
    res.json({ data: invoices });
  } catch (err) { next(err); }
});

billingRoutes.get("/subscription/:subscriptionId", requireApiKey, async (req, res, next) => {
  try {
    const invoices = await invoiceService.listBySubscription(req.params.subscriptionId as string);
    res.json({ data: invoices });
  } catch (err) { next(err); }
});

billingRoutes.get("/:id", requireApiKey, async (req, res, next) => {
  try {
    const invoice = await invoiceService.getById(req.params.id as string);
    res.json({ data: invoice });
  } catch (err) { next(err); }
});

billingRoutes.get("/:id/pdf", requireApiKey, async (req, res, next) => {
  try {
    const pdfUrl = await invoiceService.getPdf(req.params.id as string);
    res.redirect(pdfUrl);
  } catch (err) { next(err); }
});
