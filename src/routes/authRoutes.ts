import { Router } from "express";
import { auth } from "../auth";
import { env } from "../config/env";
import { providerRepository } from "../repositories/providerRepository";
import { requestHeaders, requireUser, type UserRequest } from "../user";

export const authRouter = Router();
const frontendSettingsUrl = `${env.frontendUrl.replace(/\/$/, "")}/settings`;

authRouter.get("/providers/:provider/url", requireUser, (req: UserRequest, res) => {
  const provider = String(req.params.provider).toLowerCase();
  if (!["gmail", "google"].includes(provider)) {
    return res.status(400).json({ detail: "Unsupported provider" });
  }

  if (!env.googleClientId || !env.googleRedirectUri) {
    return res.status(500).json({ detail: "Google OAuth env vars are missing" });
  }

  const state = String(req.query.state ?? "google");
  const scope = [
    "openid",
    "email",
    "profile",
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/gmail.readonly",
  ].join(" ");

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", env.googleClientId);
  authUrl.searchParams.set("redirect_uri", env.googleRedirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", scope);
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");
  authUrl.searchParams.set("state", state);

  res.json({
    auth_url: authUrl.toString(),
    provider,
    state,
  });
});

authRouter.get("/oauth/callback/:provider", async (req, res) => {
  const provider = String(req.params.provider).toLowerCase();
  if (!["google", "gmail"].includes(provider)) {
    return res.status(400).json({ detail: "Unsupported provider" });
  }

  const code = String(req.query.code ?? "");
  if (!code) {
    return res.status(400).json({ detail: "Missing authorization code" });
  }

  if (!env.googleClientId || !env.googleClientSecret || !env.googleRedirectUri) {
    return res.status(500).json({ detail: "Google OAuth env vars are missing" });
  }

  try {
    // Mirror previous Python flow: exchange code, fetch profile, save user+tokens.
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env.googleClientId,
        client_secret: env.googleClientSecret,
        code,
        grant_type: "authorization_code",
        redirect_uri: env.googleRedirectUri,
      }),
    });

    if (!tokenRes.ok) {
      const tokenError = await tokenRes.text();
      return res.status(400).json({ detail: `Token exchange failed: ${tokenError}` });
    }
    const tokenData = (await tokenRes.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
    };

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!profileRes.ok) {
      const profileError = await profileRes.text();
      return res.status(400).json({ detail: `Profile fetch failed: ${profileError}` });
    }
    await profileRes.json();

    const session = await auth.api.getSession({ headers: requestHeaders(req) });
    const userId = session?.user?.id
      ?? (req.headers["x-user-id"] as string | undefined)
      ?? (req.query.user_id as string | undefined);
    if (!userId) {
      return res.status(401).json({ detail: "Sign in first, then connect Gmail from Settings." });
    }

    const previous = await providerRepository.findGoogleProvider(userId);
    await providerRepository.upsertGoogleProvider(userId, {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token ?? previous?.refreshToken ?? null,
      expiresAt: tokenData.expires_in ? new Date(Date.now() + tokenData.expires_in * 1000) : null,
      scope: tokenData.scope ?? null,
    });

    const state = String(req.query.state ?? "google");
    const returnBase = state === "onboarding"
      ? `${env.frontendUrl.replace(/\/$/, "")}/onboarding`
      : frontendSettingsUrl;
    const redirectUrl = new URL(returnBase);
    redirectUrl.searchParams.set("gmail", "connected");
    redirectUrl.searchParams.set("provider", "google");
    return res.redirect(302, redirectUrl.toString());
  } catch (error) {
    const redirectUrl = new URL(frontendSettingsUrl);
    redirectUrl.searchParams.set("gmail", "error");
    redirectUrl.searchParams.set(
      "detail",
      error instanceof Error ? error.message : "Authentication failed",
    );
    return res.redirect(302, redirectUrl.toString());
  }
});
