"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.triggerWebhookService = void 0;
const campaignRepository_1 = require("../repositories/campaignRepository");
exports.triggerWebhookService = {
    async updateStatus(input) {
        if (!input.campaign_id || !input.status)
            return { success: false, detail: "campaign_id and status are required" };
        await campaignRepository_1.campaignRepository.update(input.campaign_id, {
            status: input.status,
            errorMessage: input.error_message ?? null,
            startedAt: ["running", "completed", "failed"].includes(input.status) ? new Date() : undefined,
            completedAt: ["completed", "failed", "cancelled"].includes(input.status) ? new Date() : undefined,
        });
        return { success: true };
    },
    async updateProgress(input) {
        if (!input.campaign_id)
            return { success: false, detail: "campaign_id is required" };
        await campaignRepository_1.campaignRepository.update(input.campaign_id, {
            processedEmails: input.processed ?? undefined,
            sentEmails: input.sent ?? undefined,
            failedEmails: input.failed ?? undefined,
        });
        return { success: true };
    },
    async setRunId(campaignId, runId) {
        if (!campaignId || !runId)
            return { success: false, detail: "campaign_id and run_id are required" };
        await campaignRepository_1.campaignRepository.update(campaignId, { triggerRunId: runId });
        return { success: true };
    },
};
