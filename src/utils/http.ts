import type { Response } from "express";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export function sendError(res: Response, error: unknown): void {
  if (error instanceof HttpError) {
    const body: { detail: string; code?: string } = { detail: error.message };
    if (error.code) body.code = error.code;
    res.status(error.status).json(body);
    return;
  }
  throw error;
}
