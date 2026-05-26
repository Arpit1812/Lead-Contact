"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
exports.requireEnv = requireEnv;
require("dotenv/config");
exports.env = {
    port: Number(process.env.PORT ?? 8000),
    backendUrl: process.env.BACKEND_URL ?? "http://localhost:8000",
    frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:3000",
    googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    googleRedirectUri: process.env.GOOGLE_REDIRECT_URI ?? "",
    googleGenerativeAiApiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "",
    triggerApiKey: process.env.TRIGGER_API_KEY ?? "",
    triggerApiUrl: process.env.TRIGGER_API_URL ?? "https://api.trigger.dev",
    triggerWebhookSecret: process.env.TRIGGER_WEBHOOK_SECRET ?? "",
    internalSecret: process.env.INTERNAL_SECRET ?? "",
    campaignDeliveryMode: process.env.CAMPAIGN_DELIVERY_MODE ?? "inline",
};
function requireEnv(name) {
    const value = exports.env[name];
    if (typeof value !== "string" || !value) {
        throw new Error(`${String(name)} is not configured`);
    }
    return value;
}
