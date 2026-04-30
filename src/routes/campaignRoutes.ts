import { Router } from "express";
import { campaignController } from "../controllers/campaignController";
import { requireUser } from "../user";

export const campaignRouter = Router();
campaignRouter.use(requireUser);

campaignRouter.post("/campaigns/send", campaignController.send);
campaignRouter.get("/campaigns", campaignController.list);
campaignRouter.post("/campaigns", campaignController.create);
campaignRouter.get("/campaigns/logs", campaignController.logs);
campaignRouter.get("/campaigns/:campaign_id", campaignController.detail);
campaignRouter.post("/campaigns/preview", campaignController.preview);
campaignRouter.get("/campaigns/stats/:campaign_id", campaignController.stats);
campaignRouter.get("/campaigns/:campaign_id/emails", campaignController.emails);
campaignRouter.get("/campaigns/:campaign_id/auto-reply", campaignController.getAutoReply);
campaignRouter.put("/campaigns/:campaign_id/auto-reply", campaignController.updateAutoReply);
campaignRouter.post("/campaigns/:campaign_id/auto-reply", campaignController.queueAutoReply);
campaignRouter.get("/campaigns/:campaign_id/conversations", campaignController.conversations);
campaignRouter.get("/campaigns/:campaign_id/conversations/:conversation_id", campaignController.conversationDetail);
