import { calendarService } from "./calendarService";
import { geminiClient } from "../integrations/geminiClient";
import { generateAIReply } from "../trigger/replyAgent";
import { env } from "../config/env";
import { promptRepository } from "../repositories/promptRepository";
import { HttpError } from "../utils/http";

export const SYSTEM_DEFAULT_PROMPT =
  "You are a helpful outreach assistant. Draft concise, polite replies, answer questions clearly, and suggest booking a meeting when the contact shows interest.";

function serialize(prompt: Awaited<ReturnType<typeof promptRepository.create>>) {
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

export const promptService = {
  async systemDefault(userId?: string | null) {
    if (!userId) {
      return { name: "System Default", description: "Built-in outreach assistant prompt", prompt_text: SYSTEM_DEFAULT_PROMPT };
    }
    const prompt = await promptRepository.findDefault(userId);
    return {
      name: prompt?.name ?? "System Default",
      description: prompt?.description ?? "Built-in outreach assistant prompt",
      prompt_text: prompt?.content ?? SYSTEM_DEFAULT_PROMPT,
    };
  },

  async create(
    userId: string,
    input: { name: string; description?: string | null; prompt_text?: string; content?: string; is_default?: boolean },
  ) {
    const content = input.prompt_text ?? input.content;
    if (!content) throw new HttpError(400, "prompt_text is required");
    const prompt = await promptRepository.create({
      userId,
      name: input.name,
      description: input.description ?? null,
      content,
      isDefault: input.is_default,
    });
    return serialize(prompt);
  },

  async list(userId: string, page: number, pageSize: number) {
    const [prompts, total] = await promptRepository.list(userId, page, pageSize);
    return { prompts: prompts.map(serialize), total, page, page_size: pageSize };
  },

  async get(userId: string, id: string) {
    const prompt = await promptRepository.findOwned(userId, id);
    if (!prompt) throw new HttpError(404, "Prompt not found");
    return serialize(prompt);
  },

  async update(
    userId: string,
    id: string,
    input: { name?: string; description?: string | null; prompt_text?: string; content?: string; is_default?: boolean },
  ) {
    const existing = await promptRepository.findOwned(userId, id);
    if (!existing) throw new HttpError(404, "Prompt not found");
    const prompt = await promptRepository.update(userId, id, {
      name: input.name,
      description: input.description,
      content: input.prompt_text ?? input.content,
      isDefault: input.is_default,
    });
    return serialize(prompt);
  },

  async setDefault(userId: string, id: string) {
    const existing = await promptRepository.findOwned(userId, id);
    if (!existing) throw new HttpError(404, "Prompt not found");
    return serialize(await promptRepository.setDefault(userId, id));
  },

  async delete(userId: string, id: string) {
    const existing = await promptRepository.findOwned(userId, id);
    if (!existing) throw new HttpError(404, "Prompt not found");
    await promptRepository.softDelete(id);
    return { success: true };
  },

  async test(userId: string, input: { user_message?: string; prompt_text?: string; cal_tools_enabled?: boolean; invite_url?: string; conversation_history?: { role: string; content: string }[] }) {
    const userMessage = input.user_message ?? "Hello";
    const promptText = input.prompt_text ?? SYSTEM_DEFAULT_PROMPT;

    // Map the playground's [{role, content}] turns to the agent's history shape so
    // the AI can see prior turns. "assistant" = the AI's own messages (outbound),
    // "user" = the contact's replies (inbound). The latest message is sent separately.
    const conversationHistory = (input.conversation_history ?? [])
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({
        direction: (m.role === "assistant" ? "outbound" : "inbound") as "inbound" | "outbound",
        subject: "AI Playground Test",
        body: m.content,
        isAutoReply: m.role === "assistant",
      }));

    if (!env.googleGenerativeAiApiKey) {
      return {
        success: true,
        ai_response: `Mock AI response: received "${userMessage}"`,
        booking_url: null,
        booking_id: null,
        cal_tools_enabled: false,
      };
    }

    const calendarStatus = await calendarService.status(userId);
    const calToolsEnabled = input.cal_tools_enabled ?? calendarStatus.cal_tools_enabled;

    const aiResponse = await generateAIReply({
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
