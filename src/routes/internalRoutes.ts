import { Router } from "express";
import { internalController } from "../controllers/internalController";

export const internalRouter = Router();

internalRouter.post("/internal/email-logs", internalController.emailLogs);
internalRouter.get("/internal/auto-reply-campaigns", internalController.autoReplyCampaigns);
internalRouter.get("/internal/conversations/:campaign_id", internalController.conversations);
internalRouter.get("/internal/message-exists/:gmail_message_id", internalController.messageExists);
internalRouter.post("/internal/record-reply", internalController.recordReply);
internalRouter.post("/internal/record-auto-reply", internalController.recordAutoReply);
internalRouter.get("/internal/users-with-auto-reply", internalController.usersWithAutoReply);
internalRouter.get("/internal/conversation-history/:conversation_id", internalController.conversationHistory);
internalRouter.get("/internal/calendar-availability/:user_id", internalController.calendarAvailability);
internalRouter.post("/internal/book-meeting", internalController.bookMeeting);
