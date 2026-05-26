"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.internalRouter = void 0;
const express_1 = require("express");
const env_1 = require("../config/env");
const internalController_1 = require("../controllers/internalController");
const providerRepository_1 = require("../repositories/providerRepository");
const internalWorkerService_1 = require("../services/internalWorkerService");
function requireInternalSecret(req, res, next) {
    if (!env_1.env.internalSecret) {
        next();
        return;
    }
    const secret = req.header("X-Internal-Secret");
    if (secret !== env_1.env.internalSecret) {
        res.status(401).json({ detail: "Unauthorized" });
        return;
    }
    next();
}
exports.internalRouter = (0, express_1.Router)();
const s = requireInternalSecret;
exports.internalRouter.post("/internal/email-logs", s, internalController_1.internalController.emailLogs);
exports.internalRouter.get("/internal/auto-reply-campaigns", s, internalController_1.internalController.autoReplyCampaigns);
exports.internalRouter.get("/internal/conversations/:campaign_id", s, internalController_1.internalController.conversations);
exports.internalRouter.get("/internal/message-exists/:gmail_message_id", s, internalController_1.internalController.messageExists);
exports.internalRouter.post("/internal/record-reply", s, internalController_1.internalController.recordReply);
exports.internalRouter.post("/internal/record-auto-reply", s, internalController_1.internalController.recordAutoReply);
exports.internalRouter.get("/internal/users-with-auto-reply", s, internalController_1.internalController.usersWithAutoReply);
exports.internalRouter.get("/internal/conversation-history/:conversation_id", s, internalController_1.internalController.conversationHistory);
exports.internalRouter.get("/internal/calendar-availability/:user_id", s, internalController_1.internalController.calendarAvailability);
exports.internalRouter.post("/internal/book-meeting", s, internalController_1.internalController.bookMeeting);
exports.internalRouter.get("/internal/due-enrollments", s, async (_req, res) => {
    res.json(await internalWorkerService_1.internalWorkerService.dueEnrollments());
});
exports.internalRouter.post("/internal/complete-enrollment-step", s, async (req, res) => {
    res.json(await internalWorkerService_1.internalWorkerService.completeEnrollmentStep(req.body));
});
exports.internalRouter.post("/internal/exit-enrollment", s, async (req, res) => {
    const { campaign_id, contact_email, reason } = req.body;
    res.json(await internalWorkerService_1.internalWorkerService.exitEnrollment(campaign_id, contact_email, reason ?? "replied"));
});
exports.internalRouter.post("/internal/refresh-token", s, async (req, res) => {
    const { user_id, provider_id, access_token, token_expiry } = req.body;
    if (!user_id || !access_token) {
        res.status(400).json({ detail: "Missing fields" });
        return;
    }
    try {
        if (provider_id) {
            await providerRepository_1.providerRepository.updateProviderById(provider_id, {
                accessToken: access_token,
                expiresAt: token_expiry ? new Date(token_expiry) : null,
            });
        }
        else {
            await providerRepository_1.providerRepository.upsertGoogleProvider(user_id, {
                accessToken: access_token,
                expiresAt: token_expiry ? new Date(token_expiry) : null,
            });
        }
        res.json({ success: true });
    }
    catch {
        res.status(500).json({ detail: "Failed to update token" });
    }
});
