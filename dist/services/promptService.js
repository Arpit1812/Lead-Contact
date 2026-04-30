"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.promptService = exports.SYSTEM_DEFAULT_PROMPT = void 0;
const calendarService_1 = require("./calendarService");
const geminiClient_1 = require("../integrations/geminiClient");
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
        const aiResponse = await geminiClient_1.geminiClient.generateReply(promptText, userMessage);
        const calendarStatus = await calendarService_1.calendarService.status(userId);
        return {
            success: true,
            ai_response: aiResponse,
            booking_url: null,
            booking_id: null,
            cal_tools_enabled: input.cal_tools_enabled ?? calendarStatus.cal_tools_enabled,
        };
    },
};
