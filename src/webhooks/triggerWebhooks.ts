import { Router, type Request, type Response, type NextFunction } from "express";
import { env } from "../config/env";
import { triggerWebhookController } from "../controllers/triggerWebhookController";

function verifyWebhookSecret(req: Request, res: Response, next: NextFunction): void {
  if (!env.triggerWebhookSecret) { next(); return; }
  const incoming = req.header("X-Trigger-Secret") ?? req.header("X-Internal-Secret") ?? "";
  if (incoming !== env.triggerWebhookSecret) {
    res.status(401).json({ detail: "Invalid webhook secret" });
    return;
  }
  next();
}

export const triggerWebhookRouter = Router();
triggerWebhookRouter.use(verifyWebhookSecret);

triggerWebhookRouter.post("/webhooks/trigger/campaign-status", triggerWebhookController.campaignStatus);
triggerWebhookRouter.post("/webhooks/trigger/campaign-progress", triggerWebhookController.campaignProgress);
triggerWebhookRouter.post("/webhooks/trigger/trigger-run-id", triggerWebhookController.triggerRunId);
