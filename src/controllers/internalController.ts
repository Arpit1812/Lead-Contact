import type { Response, Request } from "express";
import { internalWorkerService } from "../services/internalWorkerService";
import { calendarService } from "../services/calendarService";
import { sendError } from "../utils/http";

export const internalController = {
  async emailLogs(req: Request, res: Response) {
    res.json(await internalWorkerService.createEmailLog(req.body));
  },

  async autoReplyCampaigns(req: Request, res: Response) {
    res.json(await internalWorkerService.autoReplyCampaigns(String(req.query.user_id ?? "")));
  },

  async conversations(req: Request, res: Response) {
    res.json(await internalWorkerService.conversations(String(req.params.campaign_id)));
  },

  async messageExists(req: Request, res: Response) {
    res.json(await internalWorkerService.messageExists(String(req.params.gmail_message_id)));
  },

  async recordReply(req: Request, res: Response) {
    res.json(await internalWorkerService.recordReply(req.body));
  },

  async recordAutoReply(req: Request, res: Response) {
    res.json(await internalWorkerService.recordAutoReply(req.body));
  },

  async usersWithAutoReply(_req: Request, res: Response) {
    res.json(await internalWorkerService.usersWithAutoReply());
  },

  async conversationHistory(req: Request, res: Response) {
    try {
      res.json(await internalWorkerService.conversationHistory(String(req.params.conversation_id)));
    } catch (error) {
      sendError(res, error);
    }
  },

  async calendarAvailability(req: Request, res: Response) {
    try {
      res.json(await calendarService.availability(String(req.params.user_id), Number(req.query.days ?? 7), String(req.query.timezone ?? "UTC")));
    } catch (error) {
      sendError(res, error);
    }
  },

  async bookMeeting(req: Request, res: Response) {
    try {
      res.json(await calendarService.book(String(req.body?.user_id), req.body));
    } catch (error) {
      sendError(res, error);
    }
  },
};
