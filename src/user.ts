import { Request, Response, NextFunction } from "express";
import { ensureUser } from "./db";
import { auth } from "./auth";

export type UserRequest = Request & {
  userId?: string;
  file?: Express.Multer.File;
};

export function requestHeaders(req: Request): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item);
    } else if (typeof value === "string") {
      headers.set(key, value);
    }
  }
  return headers;
}

export async function requireUser(
  req: UserRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const cookieHeader = req.headers["cookie"] ?? "(none)";
    const headerUserId = req.headers["x-user-id"] as string | undefined;
    console.log(`[requireUser] ${req.method} ${req.path} | cookie: ${cookieHeader} | x-user-id: ${headerUserId ?? "(none)"}`);

    // First try Better Auth session cookie
    const session = await auth.api.getSession({ headers: requestHeaders(req) });
    console.log(`[requireUser] session result:`, JSON.stringify(session));
    if (session?.user?.id) {
      req.userId = session.user.id;
      try {
        await ensureUser(req.userId);
      } catch (ensureErr) {
        console.error(`[requireUser] ensureUser failed for ${req.userId}:`, ensureErr);
        res.status(401).json({ detail: "User not found in DB" });
        return;
      }
      next();
      return;
    }
    // Fallback: X-User-Id header (used when cookie crosses proxy boundary)
    if (headerUserId) {
      req.userId = headerUserId;
      try {
        await ensureUser(req.userId);
      } catch (ensureErr) {
        console.error(`[requireUser] ensureUser (header) failed for ${headerUserId}:`, ensureErr);
        res.status(401).json({ detail: "User not found in DB" });
        return;
      }
      next();
      return;
    }
    console.log(`[requireUser] REJECTED — no session and no x-user-id`);
    res.status(401).json({ detail: "Authentication required" });
  } catch (err) {
    console.error(`[requireUser] ERROR:`, err);
    res.status(401).json({ detail: "Authentication required" });
  }
}
