import { Router } from "express";
import { campaignController } from "../controllers/campaignController";
import { requireUser } from "../user";

export const campaignRouter = Router();
const u = requireUser;
campaignRouter.post("/campaigns/send", u, campaignController.send);
campaignRouter.post("/campaigns/preview", u, campaignController.preview);
campaignRouter.get("/campaigns/logs", u, campaignController.logs);
campaignRouter.get("/campaigns", u, campaignController.list);
campaignRouter.post("/campaigns", u, campaignController.create);
campaignRouter.get("/campaigns/stats/:campaign_id", u, campaignController.stats);
campaignRouter.get("/campaigns/:campaign_id", u, campaignController.detail);
campaignRouter.get("/campaigns/:campaign_id/emails", u, campaignController.emails);
campaignRouter.get("/campaigns/:campaign_id/auto-reply", u, campaignController.getAutoReply);
campaignRouter.put("/campaigns/:campaign_id/auto-reply", u, campaignController.updateAutoReply);
campaignRouter.post("/campaigns/:campaign_id/auto-reply", u, campaignController.queueAutoReply);
campaignRouter.get("/campaigns/:campaign_id/conversations", u, campaignController.conversations);
campaignRouter.get("/campaigns/:campaign_id/conversations/:conversation_id", u, campaignController.conversationDetail);
