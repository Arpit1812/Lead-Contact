import { Router } from "express";
import { providerRepository } from "../repositories/providerRepository";
import { requireUser, type UserRequest } from "../user";
import { HttpError, sendError } from "../utils/http";

export const providerRouter = Router();

providerRouter.get("/providers", requireUser, async (req: UserRequest, res) => {
  res.json({ providers: await providerRepository.listForUser(req.userId!) });
});

providerRouter.delete("/providers/:id", requireUser, async (req: UserRequest, res) => {
  try {
    const { count } = await providerRepository.deleteProvider(req.userId!, String(req.params.id));
    if (count === 0) throw new HttpError(404, "Provider not found");
    res.json({ success: true });
  } catch (error) {
    sendError(res, error);
  }
});
