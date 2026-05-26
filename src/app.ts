import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { env } from "./config/env";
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
import { userRouter } from "./routes/userRoutes";
import { requestHeaders } from "./user";

dotenv.config();

export const app = express();

app.use(
  cors({
    origin: [env.frontendUrl, "https://lead-contact-frontend.vercel.app", "http://localhost:3000"].filter(Boolean),
    credentials: true,
  }),
);
if (process.env.NODE_ENV !== "test") {
  const allowedOrigins = [env.frontendUrl, "https://lead-contact-frontend.vercel.app", "http://localhost:3000"].filter(Boolean);
  app.all("/api/auth/*splat", (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  }, async (req, res) => {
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


app.use("/api", authRouter);
app.use("/api", providerRouter);
app.use("/api", contactRouter);
app.use("/api", templateRouter);
app.use("/api", promptRouter);
app.use("/api", campaignRouter);
app.use("/api", calendarRouter);
app.use("/api", internalRouter);
app.use("/api", userRouter);
app.use("/api", triggerWebhookRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof ZodError) {
    res.status(400).json({ detail: err.issues.map((i) => i.message).join(", ") });
    return;
  }
  console.error(err);
  res.status(500).json({ detail: "Internal server error" });
});
