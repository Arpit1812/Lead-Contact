import { Router } from "express";
import { calendarController } from "../controllers/calendarController";
import { requireUser } from "../user";

export const calendarRouter = Router();
const u = requireUser;
calendarRouter.post("/calendar/connect", u, calendarController.connect);
calendarRouter.get("/calendar/status", u, calendarController.status);
calendarRouter.put("/calendar/toggle-tools", u, calendarController.toggleTools);
calendarRouter.post("/calendar/toggle-tools", u, calendarController.toggleTools);
calendarRouter.get("/calendar/event-types", u, calendarController.eventTypes);
calendarRouter.get("/calendar/availability", u, calendarController.availability);
calendarRouter.post("/calendar/book", u, calendarController.book);
calendarRouter.put("/calendar/event-type", u, calendarController.updateEventType);
calendarRouter.post("/calendar/event-type", u, calendarController.updateEventType);
calendarRouter.delete("/calendar/disconnect", u, calendarController.disconnect);
calendarRouter.post("/calendar/disconnect", u, calendarController.disconnect);
