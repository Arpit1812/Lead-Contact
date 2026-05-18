import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { env } from "./env";

const google = createGoogleGenerativeAI({
  apiKey: env.googleGenerativeAiApiKey,
});

export const models = {
  chat: google("gemini-2.5-flash-lite"),
  reply: google("gemini-2.5-flash-lite"),
};

export type ModelKey = keyof typeof models;
