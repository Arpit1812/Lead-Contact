"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.triggerWebhookRouter = void 0;
const express_1 = require("express");
const triggerWebhookController_1 = require("../controllers/triggerWebhookController");
exports.triggerWebhookRouter = (0, express_1.Router)();
exports.triggerWebhookRouter.post("/webhooks/trigger/campaign-status", triggerWebhookController_1.triggerWebhookController.campaignStatus);
exports.triggerWebhookRouter.post("/webhooks/trigger/campaign-progress", triggerWebhookController_1.triggerWebhookController.campaignProgress);
exports.triggerWebhookRouter.post("/webhooks/trigger/trigger-run-id", triggerWebhookController_1.triggerWebhookController.triggerRunId);
