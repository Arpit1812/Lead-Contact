"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.promptService = exports.SYSTEM_DEFAULT_PROMPT = void 0;
const calendarService_1 = require("./calendarService");
const replyAgent_1 = require("../trigger/replyAgent");
const env_1 = require("../config/env");
const promptRepository_1 = require("../repositories/promptRepository");
const http_1 = require("../utils/http");
exports.SYSTEM_DEFAULT_PROMPT = "You are a helpful outreach assistant. Draft concise, polite replies, answer questions clearly, and suggest booking a meeting when the contact shows interest.";
function serialize(prompt) {
    return {
        id: prompt.id,
        name: prompt.name,
        description: prompt.description,
        prompt_text: prompt.content,
        content: prompt.content,
        is_default: prompt.isDefault,
        is_active: prompt.isActive,
        created_at: prompt.createdAt,
        updated_at: prompt.updatedAt,
    };
}
exports.promptService = {
    async systemDefault(userId) {
        if (!userId) {
            return { name: "System Default", description: "Built-in outreach assistant prompt", prompt_text: exports.SYSTEM_DEFAULT_PROMPT };
        }
        const prompt = await promptRepository_1.promptRepository.findDefault(userId);
        return {
            name: prompt?.name ?? "System Default",
            description: prompt?.description ?? "Built-in outreach assistant prompt",
            prompt_text: prompt?.content ?? exports.SYSTEM_DEFAULT_PROMPT,
        };
    },
    async create(userId, input) {
        const content = input.prompt_text ?? input.content;
        if (!content)
            throw new http_1.HttpError(400, "prompt_text is required");
        const prompt = await promptRepository_1.promptRepository.create({
            userId,
            name: input.name,
            description: input.description ?? null,
            content,
            isDefault: input.is_default,
        });
        return serialize(prompt);
    },
    async list(userId, page, pageSize) {
        const [prompts, total] = await promptRepository_1.promptRepository.list(userId, page, pageSize);
        return { prompts: prompts.map(serialize), total, page, page_size: pageSize };
    },
    async get(userId, id) {
        const prompt = await promptRepository_1.promptRepository.findOwned(userId, id);
        if (!prompt)
            throw new http_1.HttpError(404, "Prompt not found");
        return serialize(prompt);
    },
    async update(userId, id, input) {
        const existing = await promptRepository_1.promptRepository.findOwned(userId, id);
        if (!existing)
            throw new http_1.HttpError(404, "Prompt not found");
        const prompt = await promptRepository_1.promptRepository.update(userId, id, {
            name: input.name,
            description: input.description,
            content: input.prompt_text ?? input.content,
            isDefault: input.is_default,
        });
        return serialize(prompt);
    },
    async setDefault(userId, id) {
        const existing = await promptRepository_1.promptRepository.findOwned(userId, id);
        if (!existing)
            throw new http_1.HttpError(404, "Prompt not found");
        return serialize(await promptRepository_1.promptRepository.setDefault(userId, id));
    },
    async delete(userId, id) {
        const existing = await promptRepository_1.promptRepository.findOwned(userId, id);
        if (!existing)
            throw new http_1.HttpError(404, "Prompt not found");
        await promptRepository_1.promptRepository.softDelete(id);
        return { success: true };
    },
    async test(userId, input) {
        const userMessage = input.user_message ?? "Hello";
        const promptText = input.prompt_text ?? exports.SYSTEM_DEFAULT_PROMPT;
        // Map the playground's [{role, content}] turns to the agent's history shape so
        // the AI can see prior turns. "assistant" = the AI's own messages (outbound),
        // "user" = the contact's replies (inbound). The latest message is sent separately.
        const conversationHistory = (input.conversation_history ?? [])
            .filter((m) => m.role === "user" || m.role === "assistant")
            .map((m) => ({
            direction: (m.role === "assistant" ? "outbound" : "inbound"),
            subject: "AI Playground Test",
            body: m.content,
            isAutoReply: m.role === "assistant",
        }));
        if (!env_1.env.googleGenerativeAiApiKey) {
            return {
                success: true,
                ai_response: `Mock AI response: received "${userMessage}"`,
                booking_url: null,
                booking_id: null,
                cal_tools_enabled: false,
            };
        }
        const calendarStatus = await calendarService_1.calendarService.status(userId);
        const calToolsEnabled = input.cal_tools_enabled ?? calendarStatus.cal_tools_enabled;
        const aiResponse = await (0, replyAgent_1.generateAIReply)({
            originalSubject: "AI Playground Test",
            contactEmail: "test@example.com",
            contactName: "Test User",
            userId,
            replySubject: "AI Playground Test",
            replyBody: userMessage,
            conversationHistory,
            campaignContext: "AI Playground test",
            customPrompt: promptText,
            calToolsEnabled,
            inviteUrl: input.invite_url ?? undefined,
        });
        return {
            success: true,
            ai_response: aiResponse.body,
            booking_url: null,
            booking_id: null,
            cal_tools_enabled: calToolsEnabled,
        };
    },
};
