import { gmailClient } from "../integrations/gmailClient";
import { providerRepository } from "../repositories/providerRepository";
import { HttpError } from "../utils/http";

const REFRESH_SKEW_MS = 5 * 60 * 1000;

export const gmailTokenService = {
  async getValidAccessToken(userId: string, providerId?: string | null) {
    const provider = providerId
      ? await providerRepository.findGoogleProviderById(userId, providerId)
      : await providerRepository.findGoogleProvider(userId);

    if (!provider?.accessToken) {
      throw new HttpError(400, "Gmail is not connected. Connect Gmail in Settings before sending campaigns.");
    }

    if (!provider.expiresAt || provider.expiresAt.getTime() - Date.now() > REFRESH_SKEW_MS) {
      return provider;
    }

    if (!provider.refreshToken) {
      throw new HttpError(400, "Gmail token expired. Reconnect Gmail in Settings.");
    }

    const refreshed = await gmailClient.refreshAccessToken(provider.refreshToken);
    const expiresAt = refreshed.expires_in ? new Date(Date.now() + refreshed.expires_in * 1000) : null;
    return providerRepository.upsertGoogleProvider(userId, {
      accessToken: refreshed.access_token,
      refreshToken: refreshed.refresh_token ?? provider.refreshToken,
      expiresAt,
      scope: refreshed.scope ?? provider.scope,
      email: provider.email,
    });
  },
};
