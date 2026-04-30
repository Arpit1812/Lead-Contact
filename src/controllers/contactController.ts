import type { Response } from "express";
import { contactService } from "../services/contactService";
import type { UserRequest } from "../user";
import { sendError } from "../utils/http";

export const contactController = {
  async upload(req: UserRequest, res: Response) {
    try {
      if (!req.file) return res.status(400).json({ detail: "CSV file is required" });
      const source = (req.body.source as string) || req.file.originalname;
      res.status(201).json(await contactService.upload(req.userId!, source, req.file.buffer));
    } catch (error) {
      sendError(res, error);
    }
  },

  async list(req: UserRequest, res: Response) {
    res.json(await contactService.list(req.userId!, Number(req.query.page ?? 1), Number(req.query.page_size ?? 50)));
  },

  async delete(req: UserRequest, res: Response) {
    try {
      res.json(await contactService.delete(req.userId!, String(req.params.contact_id)));
    } catch (error) {
      sendError(res, error);
    }
  },

  async deleteBySource(req: UserRequest, res: Response) {
    res.json(await contactService.deleteBySource(req.userId!, String(req.params.source)));
  },

  async stats(req: UserRequest, res: Response) {
    res.json(await contactService.stats(req.userId!));
  },

  async uploads(req: UserRequest, res: Response) {
    res.json(await contactService.uploads(req.userId!));
  },

  async bySource(req: UserRequest, res: Response) {
    res.json(
      await contactService.listBySource(
        req.userId!,
        String(req.params.source),
        Number(req.query.page ?? 1),
        Number(req.query.page_size ?? 50),
      ),
    );
  },
};
