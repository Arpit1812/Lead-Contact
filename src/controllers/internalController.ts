import type { Response } from "express";
import { internalWorkerService } from "../services/internalWorkerService";
import { calendarService } from "../services/calendarService";
import type { UserRequest } from "../user";
import { sendError } from "../utils/http";

export const internalController = {
  async emailLogs(req: UserRequest, res: Response) {
    res.json(await internalWorkerService.createEmailLog(req.body));
  },

  async autoReplyCampaigns(req: UserRequest, res: Response) {
    res.json(await internalWorkerService.autoReplyCampaigns(String(req.query.user_id ?? req.userId ?? "")));
  },

  async conversations(req: UserRequest, res: Response) {
    res.json(await internalWorkerService.conversations(String(req.params.campaign_id)));
  },

  async messageExists(req: UserRequest, res: Response) {
    res.json(await internalWorkerService.messageExists(String(req.params.gmail_message_id)));
  },

  async recordReply(req: UserRequest, res: Response) {
    res.json(await internalWorkerService.recordReply(req.body));
  },

  async recordAutoReply(req: UserRequest, res: Response) {
    res.json(await internalWorkerService.recordAutoReply(req.body));
  },

  async usersWithAutoReply(_req: UserRequest, res: Response) {
    res.json(await internalWorkerService.usersWithAutoReply());
  },

  async conversationHistory(req: UserRequest, res: Response) {
    res.json(await internalWorkerService.conversationHistory(String(req.params.conversation_id)));
  },

  async calendarAvailability(req: UserRequest, res: Response) {
    try {
      res.json(await calendarService.availability(String(req.params.user_id), Number(req.query.days ?? 7), String(req.query.timezone ?? "UTC")));
    } catch (error) {
      sendError(res, error);
    }
  },

  async bookMeeting(req: UserRequest, res: Response) {
    try {
      res.json(await calendarService.book(String(req.body?.user_id ?? req.userId), req.body));
    } catch (error) {
      sendError(res, error);
    }
  },
};
