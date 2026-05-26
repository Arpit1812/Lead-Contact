"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../auth");
const env_1 = require("../config/env");
const providerRepository_1 = require("../repositories/providerRepository");
const user_1 = require("../user");
exports.authRouter = (0, express_1.Router)();
const frontendSettingsUrl = `${env_1.env.frontendUrl.replace(/\/$/, "")}/settings`;
exports.authRouter.get("/providers/:provider/url", user_1.requireUser, (req, res) => {
    const provider = String(req.params.provider).toLowerCase();
    if (!["gmail", "google"].includes(provider)) {
        return res.status(400).json({ detail: "Unsupported provider" });
    }
    if (!env_1.env.googleClientId || !env_1.env.googleRedirectUri) {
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
    authUrl.searchParams.set("client_id", env_1.env.googleClientId);
    authUrl.searchParams.set("redirect_uri", env_1.env.googleRedirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", scope);
    authUrl.searchParams.set("access_type", "offline");
    authUrl.searchParams.set("prompt", "consent");
    authUrl.searchParams.set("state", state);
    res.json({ auth_url: authUrl.toString(), provider, state });
});
exports.authRouter.get("/oauth/callback/:provider", async (req, res) => {
    const provider = String(req.params.provider).toLowerCase();
    if (!["google", "gmail"].includes(provider)) {
        return res.status(400).json({ detail: "Unsupported provider" });
    }
    const code = String(req.query.code ?? "");
    if (!code) {
        return res.status(400).json({ detail: "Missing authorization code" });
    }
    if (!env_1.env.googleClientId || !env_1.env.googleClientSecret || !env_1.env.googleRedirectUri) {
        return res.status(500).json({ detail: "Google OAuth env vars are missing" });
    }
    try {
        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                client_id: env_1.env.googleClientId,
                client_secret: env_1.env.googleClientSecret,
                code,
                grant_type: "authorization_code",
                redirect_uri: env_1.env.googleRedirectUri,
            }),
        });
        if (!tokenRes.ok) {
            const tokenError = await tokenRes.text();
            return res.status(400).json({ detail: `Token exchange failed: ${tokenError}` });
        }
        const tokenData = (await tokenRes.json());
        const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
            headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        if (!profileRes.ok) {
            const profileError = await profileRes.text();
            return res.status(400).json({ detail: `Profile fetch failed: ${profileError}` });
        }
        const profile = (await profileRes.json());
        const gmailEmail = profile.email ?? "";
        const session = await auth_1.auth.api.getSession({ headers: (0, user_1.requestHeaders)(req) });
        const userId = session?.user?.id
            ?? req.headers["x-user-id"]
            ?? req.query.user_id;
        if (!userId) {
            return res.status(401).json({ detail: "Sign in first, then connect Gmail from Settings." });
        }
        await providerRepository_1.providerRepository.upsertGoogleProvider(userId, {
            accessToken: tokenData.access_token,
            refreshToken: tokenData.refresh_token ?? null,
            expiresAt: tokenData.expires_in ? new Date(Date.now() + tokenData.expires_in * 1000) : null,
            scope: tokenData.scope ?? null,
            email: gmailEmail,
        });
        const state = String(req.query.state ?? "google");
        const returnBase = state === "onboarding"
            ? `${env_1.env.frontendUrl.replace(/\/$/, "")}/onboarding`
            : frontendSettingsUrl;
        const redirectUrl = new URL(returnBase);
        redirectUrl.searchParams.set("gmail", "connected");
        redirectUrl.searchParams.set("provider", "google");
        return res.redirect(302, redirectUrl.toString());
    }
    catch (error) {
        const redirectUrl = new URL(frontendSettingsUrl);
        redirectUrl.searchParams.set("gmail", "error");
        redirectUrl.searchParams.set("detail", error instanceof Error ? error.message : "Authentication failed");
        return res.redirect(302, redirectUrl.toString());
    }
});
