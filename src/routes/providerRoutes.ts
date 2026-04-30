import { Router } from "express";
import { providerRepository } from "../repositories/providerRepository";
import { requireUser, type UserRequest } from "../user";

export const providerRouter = Router();

providerRouter.get("/providers", requireUser, async (req: UserRequest, res) => {
  res.json({ providers: await providerRepository.listForUser(req.userId!) });
});
