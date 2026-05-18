import { Router } from "express";
import { templateController } from "../controllers/templateController";
import { requireUser } from "../user";

export const templateRouter = Router();
const u = requireUser;
templateRouter.post("/templates", u, templateController.create);
templateRouter.get("/templates", u, templateController.list);
templateRouter.get("/templates/:template_id", u, templateController.get);
templateRouter.put("/templates/:template_id", u, templateController.update);
templateRouter.delete("/templates/:template_id", u, templateController.delete);
templateRouter.post("/templates/:template_id/preview", u, templateController.preview);
