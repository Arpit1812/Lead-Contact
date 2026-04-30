import { campaignRepository } from "../repositories/campaignRepository";

export const triggerWebhookService = {
  async updateStatus(input: { campaign_id?: string; status?: string; error_message?: string | null }) {
    if (!input.campaign_id || !input.status) return { success: false, detail: "campaign_id and status are required" };
    await campaignRepository.update(input.campaign_id, {
      status: input.status,
      errorMessage: input.error_message ?? null,
      startedAt: ["running", "completed", "failed"].includes(input.status) ? new Date() : undefined,
      completedAt: ["completed", "failed", "cancelled"].includes(input.status) ? new Date() : undefined,
    });
    return { success: true };
  },

  async updateProgress(input: { campaign_id?: string; processed?: number; sent?: number; failed?: number }) {
    if (!input.campaign_id) return { success: false, detail: "campaign_id is required" };
    await campaignRepository.update(input.campaign_id, {
      processedEmails: input.processed ?? undefined,
      sentEmails: input.sent ?? undefined,
      failedEmails: input.failed ?? undefined,
    });
    return { success: true };
  },

  async setRunId(campaignId?: string, runId?: string) {
    if (!campaignId || !runId) return { success: false, detail: "campaign_id and run_id are required" };
    await campaignRepository.update(campaignId, { triggerRunId: runId });
    return { success: true };
  },
};
