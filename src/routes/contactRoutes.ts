import { Router } from "express";
import multer from "multer";
import { contactController } from "../controllers/contactController";
import { requireUser } from "../user";

const upload = multer({ storage: multer.memoryStorage() });
export const contactRouter = Router();
contactRouter.use(requireUser);

contactRouter.post("/contacts/upload", upload.single("file"), contactController.upload);
contactRouter.get("/contacts", contactController.list);
contactRouter.delete("/contacts/by-source/:source", contactController.deleteBySource);
contactRouter.get("/contacts/stats", contactController.stats);
contactRouter.get("/contacts/uploads", contactController.uploads);
contactRouter.get("/contacts/by-source/:source", contactController.bySource);
contactRouter.delete("/contacts/:contact_id", contactController.delete);
