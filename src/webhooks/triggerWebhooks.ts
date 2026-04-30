import { Router } from "express";
import { triggerWebhookController } from "../controllers/triggerWebhookController";

export const triggerWebhookRouter = Router();

triggerWebhookRouter.post("/webhooks/trigger/campaign-status", triggerWebhookController.campaignStatus);
triggerWebhookRouter.post("/webhooks/trigger/campaign-progress", triggerWebhookController.campaignProgress);
triggerWebhookRouter.post("/webhooks/trigger/trigger-run-id", triggerWebhookController.triggerRunId);
