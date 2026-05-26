import { env } from "../config/env";

export type GmailTokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
};

export type GmailSendResult = {
  id?: string;
  threadId?: string;
};

/** Thrown when Google rejects the refresh token (expired/revoked) and the user must re-authorize. */
export class GmailReauthRequiredError extends Error {
  constructor(message = "Gmail authorization expired or was revoked") {
    super(message);
    this.name = "GmailReauthRequiredError";
  }
}

function toBase64Url(input: string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export class GmailClient {
  async refreshAccessToken(refreshToken: string): Promise<GmailTokenResponse> {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env.googleClientId,
        client_secret: env.googleClientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      // Google returns 400 invalid_grant when the refresh token is expired or revoked.
      if (response.status === 400 && text.includes("invalid_grant")) {
        throw new GmailReauthRequiredError();
      }
      throw new Error(`Gmail token refresh failed: ${response.status} ${text}`);
    }

    return (await response.json()) as GmailTokenResponse;
  }

  async sendHtmlEmail(accessToken: string, to: string, subject: string, htmlBody: string): Promise<GmailSendResult> {
    const rawMessage = [
      `To: ${to}`,
      `Subject: ${subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset="UTF-8"',
      "",
      htmlBody,
    ].join("\r\n");

    const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: toBase64Url(rawMessage) }),
    });

    if (!response.ok) {
      throw new Error(`Gmail send failed: ${response.status} ${await response.text()}`);
    }

    return (await response.json()) as GmailSendResult;
  }
}

export const gmailClient = new GmailClient();
