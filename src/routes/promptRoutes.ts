import { Router } from "express";
import { promptController } from "../controllers/promptController";
import { requireUser } from "../user";

export const promptRouter = Router();

promptRouter.get("/prompts/system-default", promptController.systemDefault);
promptRouter.post("/prompts", requireUser, promptController.create);
promptRouter.get("/prompts", requireUser, promptController.list);
promptRouter.get("/prompts/:prompt_id", requireUser, promptController.get);
promptRouter.put("/prompts/:prompt_id", requireUser, promptController.update);
promptRouter.post("/prompts/:prompt_id/set-default", requireUser, promptController.setDefault);
promptRouter.delete("/prompts/:prompt_id", requireUser, promptController.delete);
promptRouter.post("/prompts/test", requireUser, promptController.test);
