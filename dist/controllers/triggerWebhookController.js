"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.triggerWebhookController = void 0;
const triggerWebhookService_1 = require("../services/triggerWebhookService");
exports.triggerWebhookController = {
    async campaignStatus(req, res) {
        res.json(await triggerWebhookService_1.triggerWebhookService.updateStatus(req.body));
    },
    async campaignProgress(req, res) {
        res.json(await triggerWebhookService_1.triggerWebhookService.updateProgress(req.body));
    },
    async triggerRunId(req, res) {
        res.json(await triggerWebhookService_1.triggerWebhookService.setRunId(String(req.query.campaign_id ?? req.body?.campaign_id ?? ""), String(req.query.run_id ?? req.body?.run_id ?? "")));
    },
};
