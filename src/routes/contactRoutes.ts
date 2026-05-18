import { Router } from "express";
import multer from "multer";
import { contactController } from "../controllers/contactController";
import { requireUser } from "../user";

const upload = multer({ storage: multer.memoryStorage() });
export const contactRouter = Router();
const u = requireUser;
contactRouter.post("/contacts/upload", u, upload.single("file"), contactController.upload);
contactRouter.get("/contacts", u, contactController.list);
contactRouter.delete("/contacts/by-source/:source", u, contactController.deleteBySource);
contactRouter.get("/contacts/stats", u, contactController.stats);
contactRouter.get("/contacts/uploads", u, contactController.uploads);
contactRouter.get("/contacts/by-source/:source", u, contactController.bySource);
contactRouter.delete("/contacts/:contact_id", u, contactController.delete);
