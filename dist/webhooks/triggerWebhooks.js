"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.triggerWebhookRouter = void 0;
const express_1 = require("express");
const env_1 = require("../config/env");
const triggerWebhookController_1 = require("../controllers/triggerWebhookController");
function verifyWebhookSecret(req, res, next) {
    if (!env_1.env.triggerWebhookSecret) {
        next();
        return;
    }
    const incoming = req.header("X-Trigger-Secret") ?? req.header("X-Internal-Secret") ?? "";
    if (incoming !== env_1.env.triggerWebhookSecret) {
        res.status(401).json({ detail: "Invalid webhook secret" });
        return;
    }
    next();
}
exports.triggerWebhookRouter = (0, express_1.Router)();
exports.triggerWebhookRouter.use(verifyWebhookSecret);
exports.triggerWebhookRouter.post("/webhooks/trigger/campaign-status", triggerWebhookController_1.triggerWebhookController.campaignStatus);
exports.triggerWebhookRouter.post("/webhooks/trigger/campaign-progress", triggerWebhookController_1.triggerWebhookController.campaignProgress);
exports.triggerWebhookRouter.post("/webhooks/trigger/trigger-run-id", triggerWebhookController_1.triggerWebhookController.triggerRunId);
