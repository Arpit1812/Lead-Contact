import type { Response } from "express";
import { z } from "zod";
import { templateService } from "../services/templateService";
import type { UserRequest } from "../user";
import { sendError } from "../utils/http";

export const templateController = {
  async create(req: UserRequest, res: Response) {
    const body = z.object({ name: z.string(), subject: z.string(), body: z.string() }).parse(req.body);
    res.status(201).json(await templateService.create(req.userId!, body));
  },

  async list(req: UserRequest, res: Response) {
    res.json(await templateService.list(req.userId!, Number(req.query.page ?? 1), Number(req.query.page_size ?? 50)));
  },

  async get(req: UserRequest, res: Response) {
    try {
      res.json(await templateService.get(req.userId!, String(req.params.template_id)));
    } catch (error) {
      sendError(res, error);
    }
  },

  async update(req: UserRequest, res: Response) {
    try {
      const body = z.object({ name: z.string().optional(), subject: z.string().optional(), body: z.string().optional() }).parse(req.body);
      res.json(await templateService.update(req.userId!, String(req.params.template_id), body));
    } catch (error) {
      sendError(res, error);
    }
  },

  async delete(req: UserRequest, res: Response) {
    try {
      res.json(await templateService.delete(req.userId!, String(req.params.template_id)));
    } catch (error) {
      sendError(res, error);
    }
  },

  async preview(req: UserRequest, res: Response) {
    try {
      const variables = (req.body?.sample_data ?? req.body?.variables ?? {}) as Record<string, string>;
      res.json(await templateService.preview(req.userId!, String(req.params.template_id), variables));
    } catch (error) {
      sendError(res, error);
    }
  },
};
