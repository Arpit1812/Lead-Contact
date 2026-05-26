"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gmailTokenService = void 0;
const gmailClient_1 = require("../integrations/gmailClient");
const providerRepository_1 = require("../repositories/providerRepository");
const http_1 = require("../utils/http");
const REFRESH_SKEW_MS = 5 * 60 * 1000;
exports.gmailTokenService = {
    async getValidAccessToken(userId, providerId) {
        const provider = providerId
            ? await providerRepository_1.providerRepository.findGoogleProviderById(userId, providerId)
            : await providerRepository_1.providerRepository.findGoogleProvider(userId);
        if (!provider?.accessToken) {
            throw new http_1.HttpError(400, "Gmail is not connected. Connect Gmail in Settings before sending campaigns.");
        }
        if (!provider.expiresAt || provider.expiresAt.getTime() - Date.now() > REFRESH_SKEW_MS) {
            return provider;
        }
        if (!provider.refreshToken) {
            throw new http_1.HttpError(400, "Gmail token expired. Reconnect Gmail in Settings.");
        }
        const refreshed = await gmailClient_1.gmailClient.refreshAccessToken(provider.refreshToken);
        const expiresAt = refreshed.expires_in ? new Date(Date.now() + refreshed.expires_in * 1000) : null;
        return providerRepository_1.providerRepository.upsertGoogleProvider(userId, {
            accessToken: refreshed.access_token,
            refreshToken: refreshed.refresh_token ?? provider.refreshToken,
            expiresAt,
            scope: refreshed.scope ?? provider.scope,
            email: provider.email,
        });
    },
};
