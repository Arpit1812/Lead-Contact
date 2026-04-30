import type { Request, Response } from "express";
import { triggerWebhookService } from "../services/triggerWebhookService";

export const triggerWebhookController = {
  async campaignStatus(req: Request, res: Response) {
    res.json(await triggerWebhookService.updateStatus(req.body));
  },

  async campaignProgress(req: Request, res: Response) {
    res.json(await triggerWebhookService.updateProgress(req.body));
  },

  async triggerRunId(req: Request, res: Response) {
    res.json(
      await triggerWebhookService.setRunId(
        String(req.query.campaign_id ?? req.body?.campaign_id ?? ""),
        String(req.query.run_id ?? req.body?.run_id ?? ""),
      ),
    );
  },
};
