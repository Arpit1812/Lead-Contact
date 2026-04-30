import { env } from "../config/env";

export class GeminiClient {
  async generateReply(systemPrompt: string, userMessage: string): Promise<string> {
    if (!env.googleGenerativeAiApiKey) {
      return `Mock AI response: received "${userMessage}"`;
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${env.googleGenerativeAiApiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: `${systemPrompt}\n\nUser message: ${userMessage}` }],
            },
          ],
        }),
      },
    );

    if (!response.ok) {
      throw new Error(`Gemini request failed: ${response.status} ${await response.text()}`);
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim() || "";
  }
}

export const geminiClient = new GeminiClient();
