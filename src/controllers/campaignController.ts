import type { Request, Response } from "express";
import { z } from "zod";
import { campaignService } from "../services/campaignService";
import type { UserRequest } from "../user";
import { sendError } from "../utils/http";

export const campaignController = {
  async send(req: UserRequest, res: Response) {
    try {
      const body = z
        .object({
          csv_source: z.string(),
          steps: z.array(z.object({
            step_number: z.number(),
            delay_days: z.number().min(0),
            channel: z.string().default("email"),
            template_id: z.string(),
          })).min(1),
          provider_id: z.string().nullable().optional(),
          prompt_id: z.string().nullable().optional(),
          name: z.string().optional(),
          auto_reply_enabled: z.boolean().optional(),
          max_replies_per_thread: z.number().optional(),
          invite_url: z.string().nullable().optional(),
        })
        .parse(req.body);
      res.json(await campaignService.send(req.userId!, body));
    } catch (error) {
      sendError(res, error);
    }
  },

  async list(req: UserRequest, res: Response) {
    const page = Number(req.query.page ?? 1);
    const pageSize = Number(req.query.page_size ?? 50);
    const status = req.query.status ? String(req.query.status) : undefined;
    res.json(await campaignService.list(req.userId!, page, pageSize, status));
  },

  async create(req: UserRequest, res: Response) {
    try {
      const body = z.object({ name: z.string(), csv_source: z.string().optional(), template_id: z.string().optional(), prompt_id: z.string().optional() }).parse(req.body);
      res.status(201).json(await campaignService.createDraft(req.userId!, body));
    } catch (error) {
      sendError(res, error);
    }
  },

  async logs(req: UserRequest, res: Response) {
    const page = Number(req.query.page ?? 1);
    const pageSize = Number(req.query.page_size ?? 20);
    const status = req.query.status ? String(req.query.status) : undefined;
    res.json(await campaignService.logs(req.userId!, page, pageSize, status));
  },

  async detail(req: UserRequest, res: Response) {
    try {
      res.json(await campaignService.detail(req.userId!, String(req.params.campaign_id)));
    } catch (error) {
      sendError(res, error);
    }
  },

  async preview(req: UserRequest, res: Response) {
    try {
      const body = z.object({ csv_source: z.string(), template_id: z.string() }).parse(req.body);
      res.json(await campaignService.preview(req.userId!, body));
    } catch (error) {
      sendError(res, error);
    }
  },

  async stats(req: UserRequest, res: Response) {
    try {
      res.json(await campaignService.stats(req.userId!, String(req.params.campaign_id)));
    } catch (error) {
      sendError(res, error);
    }
  },

  async emails(req: UserRequest, res: Response) {
    const page = Number(req.query.page ?? 1);
    const pageSize = Number(req.query.page_size ?? 20);
    res.json(await campaignService.logs(req.userId!, page, pageSize, undefined, String(req.params.campaign_id)));
  },

  async getAutoReply(req: UserRequest, res: Response) {
    try {
      res.json(await campaignService.getAutoReply(req.userId!, String(req.params.campaign_id)));
    } catch (error) {
      sendError(res, error);
    }
  },

  async updateAutoReply(req: UserRequest, res: Response) {
    try {
      const body = z
        .object({
          enabled: z.boolean().optional(),
          subject: z.string().optional(),
          body: z.string().optional(),
          max_replies: z.number().optional(),
          prompt_id: z.string().nullable().optional(),
        })
        .parse(req.body);
      res.json(await campaignService.updateAutoReply(req.userId!, String(req.params.campaign_id), body));
    } catch (error) {
      sendError(res, error);
    }
  },

  async queueAutoReply(_req: Request, res: Response) {
    res.json({ success: true, queued: true });
  },

  async conversations(req: UserRequest, res: Response) {
    try {
      const page = Number(req.query.page ?? 1);
      const pageSize = Number(req.query.page_size ?? 20);
      res.json(await campaignService.conversations(req.userId!, String(req.params.campaign_id), page, pageSize));
    } catch (error) {
      sendError(res, error);
    }
  },

  async conversationDetail(req: UserRequest, res: Response) {
    try {
      res.json(
        await campaignService.conversationDetail(
          req.userId!,
          String(req.params.campaign_id),
          String(req.params.conversation_id),
        ),
      );
    } catch (error) {
      sendError(res, error);
    }
  },

  async steps(req: UserRequest, res: Response) {
    try {
      res.json(await campaignService.steps(req.userId!, String(req.params.campaign_id)));
    } catch (error) { sendError(res, error); }
  },

  async enrollments(req: UserRequest, res: Response) {
    try {
      res.json(await campaignService.enrollmentStats(req.userId!, String(req.params.campaign_id)));
    } catch (error) { sendError(res, error); }
  },
};
