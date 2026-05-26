"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gmailTokenService = exports.GMAIL_RECONNECT_CODE = void 0;
const gmailClient_1 = require("../integrations/gmailClient");
const providerRepository_1 = require("../repositories/providerRepository");
const http_1 = require("../utils/http");
const REFRESH_SKEW_MS = 5 * 60 * 1000;
exports.GMAIL_RECONNECT_CODE = "gmail_reconnect_required";
exports.gmailTokenService = {
    async getValidAccessToken(userId, providerId) {
        const provider = providerId
            ? await providerRepository_1.providerRepository.findGoogleProviderById(userId, providerId)
            : await providerRepository_1.providerRepository.findGoogleProvider(userId);
        if (!provider?.accessToken) {
            throw new http_1.HttpError(400, "Gmail is not connected. Connect Gmail in Settings before sending campaigns.", exports.GMAIL_RECONNECT_CODE);
        }
        if (!provider.expiresAt || provider.expiresAt.getTime() - Date.now() > REFRESH_SKEW_MS) {
            return provider;
        }
        if (!provider.refreshToken) {
            throw new http_1.HttpError(400, "Gmail access expired. Reconnect Gmail to continue sending.", exports.GMAIL_RECONNECT_CODE);
        }
        let refreshed;
        try {
            refreshed = await gmailClient_1.gmailClient.refreshAccessToken(provider.refreshToken);
        }
        catch (err) {
            if (err instanceof gmailClient_1.GmailReauthRequiredError) {
                // Clear the dead token so the UI reflects a disconnected state and prompts reconnect.
                await providerRepository_1.providerRepository.updateProviderById(provider.id, { accessToken: "", refreshToken: null, expiresAt: null });
                throw new http_1.HttpError(400, "Gmail access expired or was revoked. Reconnect Gmail to continue sending.", exports.GMAIL_RECONNECT_CODE);
            }
            throw err;
        }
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
