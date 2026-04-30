import { Router } from "express";
import { calendarController } from "../controllers/calendarController";
import { requireUser } from "../user";

export const calendarRouter = Router();
calendarRouter.use(requireUser);

calendarRouter.post("/calendar/connect", calendarController.connect);
calendarRouter.get("/calendar/status", calendarController.status);
calendarRouter.put("/calendar/toggle-tools", calendarController.toggleTools);
calendarRouter.post("/calendar/toggle-tools", calendarController.toggleTools);
calendarRouter.get("/calendar/event-types", calendarController.eventTypes);
calendarRouter.get("/calendar/availability", calendarController.availability);
calendarRouter.post("/calendar/book", calendarController.book);
calendarRouter.put("/calendar/event-type", calendarController.updateEventType);
calendarRouter.post("/calendar/event-type", calendarController.updateEventType);
calendarRouter.delete("/calendar/disconnect", calendarController.disconnect);
calendarRouter.post("/calendar/disconnect", calendarController.disconnect);
