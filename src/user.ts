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
    const session = await auth.api.getSession({ headers: requestHeaders(req) });
    if (session?.user?.id) {
      req.userId = session.user.id;
      await ensureUser(req.userId);
      next();
      return;
    }

    const userId = req.header("X-User-Id");
    if (!userId) {
      res.status(401).json({ detail: "Authentication required" });
      return;
    }
    await ensureUser(userId);
    req.userId = userId;
    next();
  } catch (_err) {
    res.status(401).json({ detail: "Authentication required" });
  }
}
