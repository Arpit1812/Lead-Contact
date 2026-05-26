import { gmailClient, GmailReauthRequiredError } from "../integrations/gmailClient";
import { providerRepository } from "../repositories/providerRepository";
import { HttpError } from "../utils/http";

const REFRESH_SKEW_MS = 5 * 60 * 1000;
export const GMAIL_RECONNECT_CODE = "gmail_reconnect_required";

export const gmailTokenService = {
  async getValidAccessToken(userId: string, providerId?: string | null) {
    const provider = providerId
      ? await providerRepository.findGoogleProviderById(userId, providerId)
      : await providerRepository.findGoogleProvider(userId);

    if (!provider?.accessToken) {
      throw new HttpError(400, "Gmail is not connected. Connect Gmail in Settings before sending campaigns.", GMAIL_RECONNECT_CODE);
    }

    if (!provider.expiresAt || provider.expiresAt.getTime() - Date.now() > REFRESH_SKEW_MS) {
      return provider;
    }

    if (!provider.refreshToken) {
      throw new HttpError(400, "Gmail access expired. Reconnect Gmail to continue sending.", GMAIL_RECONNECT_CODE);
    }

    let refreshed;
    try {
      refreshed = await gmailClient.refreshAccessToken(provider.refreshToken);
    } catch (err) {
      if (err instanceof GmailReauthRequiredError) {
        // Clear the dead token so the UI reflects a disconnected state and prompts reconnect.
        await providerRepository.updateProviderById(provider.id, { accessToken: "", refreshToken: null, expiresAt: null });
        throw new HttpError(400, "Gmail access expired or was revoked. Reconnect Gmail to continue sending.", GMAIL_RECONNECT_CODE);
      }
      throw err;
    }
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
