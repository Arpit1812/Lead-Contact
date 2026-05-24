import { Router, type Request, type Response, type NextFunction } from "express";
import { env } from "../config/env";
import { internalController } from "../controllers/internalController";
import { providerRepository } from "../repositories/providerRepository";
import { internalWorkerService } from "../services/internalWorkerService";

function requireInternalSecret(req: Request, res: Response, next: NextFunction): void {
  if (!env.internalSecret) { next(); return; }
  const secret = req.header("X-Internal-Secret");
  if (secret !== env.internalSecret) {
    res.status(401).json({ detail: "Unauthorized" });
    return;
  }
  next();
}

export const internalRouter = Router();

const s = requireInternalSecret;
internalRouter.post("/internal/email-logs", s, internalController.emailLogs);
internalRouter.get("/internal/auto-reply-campaigns", s, internalController.autoReplyCampaigns);
internalRouter.get("/internal/conversations/:campaign_id", s, internalController.conversations);
internalRouter.get("/internal/message-exists/:gmail_message_id", s, internalController.messageExists);
internalRouter.post("/internal/record-reply", s, internalController.recordReply);
internalRouter.post("/internal/record-auto-reply", s, internalController.recordAutoReply);
internalRouter.get("/internal/users-with-auto-reply", s, internalController.usersWithAutoReply);
internalRouter.get("/internal/conversation-history/:conversation_id", s, internalController.conversationHistory);
internalRouter.get("/internal/calendar-availability/:user_id", s, internalController.calendarAvailability);
internalRouter.post("/internal/book-meeting", s, internalController.bookMeeting);
internalRouter.get("/internal/due-enrollments", s, async (_req, res) => {
  res.json(await internalWorkerService.dueEnrollments());
});

internalRouter.post("/internal/complete-enrollment-step", s, async (req, res) => {
  res.json(await internalWorkerService.completeEnrollmentStep(req.body));
});

internalRouter.post("/internal/exit-enrollment", s, async (req, res) => {
  const { campaign_id, contact_email, reason } = req.body;
  res.json(await internalWorkerService.exitEnrollment(campaign_id, contact_email, reason ?? "replied"));
});

internalRouter.post("/internal/refresh-token", s, async (req: Request, res: Response) => {
  const { user_id, provider_id, access_token, token_expiry } = req.body;
  if (!user_id || !access_token) { res.status(400).json({ detail: "Missing fields" }); return; }
  try {
    if (provider_id) {
      await providerRepository.updateProviderById(provider_id, {
        accessToken: access_token,
        expiresAt: token_expiry ? new Date(token_expiry) : null,
      });
    } else {
      await providerRepository.upsertGoogleProvider(user_id, {
        accessToken: access_token,
        expiresAt: token_expiry ? new Date(token_expiry) : null,
      });
    }
    res.json({ success: true });
  } catch {
    res.status(500).json({ detail: "Failed to update token" });
  }
});
