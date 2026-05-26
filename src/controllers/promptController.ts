import type { Response } from "express";
import { z } from "zod";
import { promptService } from "../services/promptService";
import type { UserRequest } from "../user";
import { sendError } from "../utils/http";

const promptBody = z.object({
  name: z.string().optional(),
  description: z.string().nullable().optional(),
  prompt_text: z.string().optional(),
  content: z.string().optional(),
  is_default: z.boolean().optional(),
});

export const promptController = {
  async systemDefault(req: UserRequest, res: Response) {
    res.json(await promptService.systemDefault(req.header("X-User-Id")));
  },

  async create(req: UserRequest, res: Response) {
    const body = promptBody.extend({ name: z.string() }).parse(req.body);
    res.status(201).json(await promptService.create(req.userId!, body));
  },

  async list(req: UserRequest, res: Response) {
    res.json(await promptService.list(req.userId!, Number(req.query.page ?? 1), Number(req.query.page_size ?? 50)));
  },

  async get(req: UserRequest, res: Response) {
    try {
      res.json(await promptService.get(req.userId!, String(req.params.prompt_id)));
    } catch (error) {
      sendError(res, error);
    }
  },

  async update(req: UserRequest, res: Response) {
    try {
      res.json(await promptService.update(req.userId!, String(req.params.prompt_id), promptBody.parse(req.body)));
    } catch (error) {
      sendError(res, error);
    }
  },

  async setDefault(req: UserRequest, res: Response) {
    try {
      res.json(await promptService.setDefault(req.userId!, String(req.params.prompt_id)));
    } catch (error) {
      sendError(res, error);
    }
  },

  async delete(req: UserRequest, res: Response) {
    try {
      res.json(await promptService.delete(req.userId!, String(req.params.prompt_id)));
    } catch (error) {
      sendError(res, error);
    }
  },

  async test(req: UserRequest, res: Response) {
    try {
      const body = z
        .object({
          user_message: z.string().optional(),
          prompt_text: z.string().optional(),
          cal_tools_enabled: z.boolean().optional(),
          invite_url: z.string().optional(),
          conversation_history: z
            .array(z.object({ role: z.string(), content: z.string() }))
            .optional(),
        })
        .parse(req.body ?? {});
      res.json(await promptService.test(req.userId!, body));
    } catch (error) {
      sendError(res, error);
    }
  },
};
