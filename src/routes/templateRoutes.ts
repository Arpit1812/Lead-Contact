import { Router } from "express";
import { templateController } from "../controllers/templateController";
import { requireUser } from "../user";

export const templateRouter = Router();
templateRouter.use(requireUser);

templateRouter.post("/templates", templateController.create);
templateRouter.get("/templates", templateController.list);
templateRouter.get("/templates/:template_id", templateController.get);
templateRouter.put("/templates/:template_id", templateController.update);
templateRouter.delete("/templates/:template_id", templateController.delete);
templateRouter.post("/templates/:template_id/preview", templateController.preview);
