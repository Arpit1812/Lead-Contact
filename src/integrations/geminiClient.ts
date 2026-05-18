import { generateText } from "ai";
import { models } from "../config/models";

export class GeminiClient {
  async generateReply(systemPrompt: string, userMessage: string): Promise<string> {
    const { text } = await generateText({
      model: models.chat,
      system: systemPrompt,
      prompt: userMessage,
      maxTokens: 1500,
    });
    return text.trim();
  }
}

export const geminiClient = new GeminiClient();
