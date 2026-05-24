import { env } from "../config/env";

export type TriggerCampaignPayload = {
  campaignId: string;
  userId: string;
  csvSource: string;
  templateId: string;
  providerId: string;
  accessToken: string;
  refreshToken?: string | null;
  tokenExpiry?: string | null;
  backendUrl: string;
};

export class TriggerClient {
  async triggerCampaign(payload: TriggerCampaignPayload): Promise<{ runId?: string }> {
    if (!env.triggerApiKey) {
      return {};
    }

    const response = await fetch(`${env.triggerApiUrl}/api/v1/tasks/send-email-campaign/trigger`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.triggerApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ payload }),
    });

    if (!response.ok) {
      throw new Error(`Trigger.dev campaign trigger failed: ${response.status} ${await response.text()}`);
    }

    const data = (await response.json()) as { id?: string; runId?: string };
    return { runId: data.runId ?? data.id };
  }
}

export const triggerClient = new TriggerClient();
