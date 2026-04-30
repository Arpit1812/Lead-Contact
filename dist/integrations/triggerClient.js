"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.triggerClient = exports.TriggerClient = void 0;
const env_1 = require("../config/env");
class TriggerClient {
    async triggerCampaign(payload) {
        if (!env_1.env.triggerApiKey) {
            return {};
        }
        const response = await fetch(`${env_1.env.triggerApiUrl}/api/v1/tasks/send-email-campaign/trigger`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${env_1.env.triggerApiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ payload }),
        });
        if (!response.ok) {
            throw new Error(`Trigger.dev campaign trigger failed: ${response.status} ${await response.text()}`);
        }
        const data = (await response.json());
        return { runId: data.runId ?? data.id };
    }
}
exports.TriggerClient = TriggerClient;
exports.triggerClient = new TriggerClient();
