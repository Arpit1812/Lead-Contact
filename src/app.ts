import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { ZodError } from "zod";
import { auth } from "./auth";
import { authRouter } from "./routes/authRoutes";
import { providerRouter } from "./routes/providerRoutes";
import { contactRouter } from "./routes/contactRoutes";
import { templateRouter } from "./routes/templateRoutes";
import { promptRouter } from "./routes/promptRoutes";
import { campaignRouter } from "./routes/campaignRoutes";
import { calendarRouter } from "./routes/calendarRoutes";
import { internalRouter } from "./routes/internalRoutes";
import { triggerWebhookRouter } from "./webhooks/triggerWebhooks";
import { requestHeaders } from "./user";

dotenv.config();

export const app = express();

app.use(
  cors({
    origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
    credentials: true,
  }),
);
if (process.env.NODE_ENV !== "test") {
  app.all("/api/auth/*splat", async (req, res) => {
    const { toNodeHandler } = await import("better-auth/node");
    return toNodeHandler(auth)(req, res);
  });
}
app.use(express.json({ limit: "5mb" }));

app.get("/", (_req, res) => {
  res.json({ message: "Lead Contact API", backend: "node-ts", status: "running" });
});

app.get("/health", (_req, res) => {
  res.json({ status: "healthy" });
});

app.get("/api/me", async (req, res) => {
  const session = await auth.api.getSession({ headers: requestHeaders(req) });
  if (!session) return res.status(401).json({ detail: "Unauthorized" });
  res.json({ user: session.user, session: session.session });
});

app.use("/api", authRouter);
app.use("/api", providerRouter);
app.use("/api", contactRouter);
app.use("/api", templateRouter);
app.use("/api", promptRouter);
app.use("/api", campaignRouter);
app.use("/api", calendarRouter);
app.use("/api", internalRouter);
app.use("/api", triggerWebhookRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof ZodError) {
    res.status(400).json({ detail: err.issues.map((i) => i.message).join(", ") });
    return;
  }
  console.error(err);
  res.status(500).json({ detail: "Internal server error" });
});
