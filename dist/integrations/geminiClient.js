"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.geminiClient = exports.GeminiClient = void 0;
const ai_1 = require("ai");
const models_1 = require("../config/models");
class GeminiClient {
    async generateReply(systemPrompt, userMessage) {
        const { text } = await (0, ai_1.generateText)({
            model: models_1.models.chat,
            system: systemPrompt,
            prompt: userMessage,
            maxTokens: 1500,
        });
        return text.trim();
    }
}
exports.GeminiClient = GeminiClient;
exports.geminiClient = new GeminiClient();
