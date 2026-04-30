import type { Response } from "express";
import { z } from "zod";
import { calendarService } from "../services/calendarService";
import type { UserRequest } from "../user";
import { sendError } from "../utils/http";

export const calendarController = {
  async connect(req: UserRequest, res: Response) {
    try {
      const body = z.object({ api_key: z.string(), event_type_id: z.number().nullable().optional() }).parse(req.body);
      res.json(await calendarService.connect(req.userId!, body));
    } catch (error) {
      sendError(res, error);
    }
  },

  async status(req: UserRequest, res: Response) {
    res.json(await calendarService.status(req.userId!));
  },

  async toggleTools(req: UserRequest, res: Response) {
    try {
      const body = z.object({ enabled: z.boolean() }).parse(req.body);
      res.json(await calendarService.toggleTools(req.userId!, body.enabled));
    } catch (error) {
      sendError(res, error);
    }
  },

  async eventTypes(req: UserRequest, res: Response) {
    try {
      res.json(await calendarService.eventTypes(req.userId!));
    } catch (error) {
      sendError(res, error);
    }
  },

  async availability(req: UserRequest, res: Response) {
    try {
      res.json(await calendarService.availability(req.userId!, Number(req.query.days ?? 7), String(req.query.timezone ?? "UTC")));
    } catch (error) {
      sendError(res, error);
    }
  },

  async book(req: UserRequest, res: Response) {
    try {
      res.json(await calendarService.book(req.userId!, req.body as Record<string, unknown>));
    } catch (error) {
      sendError(res, error);
    }
  },

  async updateEventType(req: UserRequest, res: Response) {
    try {
      const body = z.object({ event_type_id: z.number().optional(), event_type_slug: z.string().optional(), event_type_name: z.string().optional() }).parse(req.body);
      res.json(await calendarService.updateEventType(req.userId!, body));
    } catch (error) {
      sendError(res, error);
    }
  },

  async disconnect(req: UserRequest, res: Response) {
    res.json(await calendarService.disconnect(req.userId!));
  },
};
