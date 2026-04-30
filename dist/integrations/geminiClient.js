"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.geminiClient = exports.GeminiClient = void 0;
const env_1 = require("../config/env");
class GeminiClient {
    async generateReply(systemPrompt, userMessage) {
        if (!env_1.env.googleGenerativeAiApiKey) {
            return `Mock AI response: received "${userMessage}"`;
        }
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${env_1.env.googleGenerativeAiApiKey}`, {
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
        });
        if (!response.ok) {
            throw new Error(`Gemini request failed: ${response.status} ${await response.text()}`);
        }
        const data = (await response.json());
        return data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim() || "";
    }
}
exports.GeminiClient = GeminiClient;
exports.geminiClient = new GeminiClient();
