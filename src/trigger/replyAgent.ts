import { generateText, tool } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";

// Model names — update here to change models across all AI features
const MODEL_REPLY = "gemini-2.5-flash-lite";
const MODEL_CHAT = "gemini-2.5-flash-lite";

export interface EmailContext {
    originalSubject: string;
    contactEmail: string;
    contactName?: string;
    userId: string;
    replySubject: string;
    replyBody: string;
    conversationHistory: Array<{
        direction: "inbound" | "outbound";
        subject: string;
        body: string;
        isAutoReply: boolean;
    }>;
    campaignContext?: string;
    customPrompt?: string;
    calToolsEnabled?: boolean;
    inviteUrl?: string;
}

const BACKEND_URL = process.env.BACKEND_URL || (() => {
    throw new Error("BACKEND_URL environment variable is required.");
})();

async function getCalendarAvailability(userId: string, daysAhead = 30) {
    try {
        const secret = process.env.INTERNAL_SECRET ?? "";
        const response = await fetch(`${BACKEND_URL}/api/internal/calendar-availability/${userId}?days=${daysAhead}&timezone=UTC`, {
            headers: { "X-Internal-Secret": secret },
        });
        if (!response.ok) return { connected: false, available_slots: [], booking_link: null };
        return await response.json();
    } catch {
        return { connected: false, available_slots: [], booking_link: null };
    }
}

async function bookMeeting(userId: string, startTime: string, endTime: string, attendeeEmail: string, attendeeName: string, notes?: string) {
    try {
        const secret = process.env.INTERNAL_SECRET ?? "";
        const response = await fetch(`${BACKEND_URL}/api/internal/book-meeting`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Internal-Secret": secret },
            body: JSON.stringify({ user_id: userId, start: startTime, end: endTime, attendee_email: attendeeEmail, attendee_name: attendeeName, notes }),
        });
        if (!response.ok) return { success: false, error: `Booking failed (${response.status})` };
        return await response.json();
    } catch (err: any) {
        return { success: false, error: err.message };
    }
}

const DEFAULT_PROMPT = `You are a professional sales representative. Your goal is to engage with prospects, understand their needs, and guide conversations toward scheduling meetings.

General Instructions:
1. ALWAYS respond to every email - keep the conversation going
2. Be friendly, professional, and consultative
3. Keep replies concise but compelling (3-5 sentences)
4. Address their specific questions or concerns
5. If they seem uninterested, acknowledge their position but offer value`;

export interface AgentResponse {
    subject: string;
    body: string;
    shouldReply: boolean;
    sentiment: "positive" | "neutral" | "negative" | "urgent";
}

export async function generateAIReply(context: EmailContext): Promise<AgentResponse> {
    // Block unsubscribe requests immediately before calling AI
    const initialSentiment = quickSentimentCheck(context.replyBody);
    if (initialSentiment === "negative") {
        return { shouldReply: false, subject: "", body: "", sentiment: "negative" };
    }

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
        console.warn("Gemini API key not set, using fallback reply");
        return getFallbackReply(context);
    }

    try {
        const historyText = context.conversationHistory
            .slice(-5)
            .map((msg) => `[${msg.direction.toUpperCase()}]: ${msg.body.substring(0, 300)}`)
            .join("\n\n");

        const basePrompt = context.customPrompt || DEFAULT_PROMPT;
        const contactEmail = context.contactEmail;
        const contactName = context.contactName || contactEmail.split("@")[0];
        const userId = context.userId;
        const calToolsEnabled = context.calToolsEnabled ?? false;

        let systemPrompt = `${basePrompt}

CONTACT: ${contactName} <${contactEmail}>
Context: ${context.campaignContext || "Business outreach"}
${context.inviteUrl ? `\nBooking link: If the contact wants to meet or schedule a call, share this link: ${context.inviteUrl}` : ""}

Previous conversation:
${historyText || "No previous messages."}

Latest email from ${contactName}:
Subject: ${context.replySubject}
Message: ${context.replyBody}`;

        if (calToolsEnabled) {
            systemPrompt += `\n\nCurrent date: ${new Date().toISOString()}\nWhen booking meetings, ONLY use times from getCalendarAvailability results.`;
        }

        const tools = calToolsEnabled ? {
            getCalendarAvailability: tool({
                description: "Get calendar availability. Use when contact asks about available times.",
                parameters: z.object({ daysAhead: z.number().optional() }),
                execute: async ({ daysAhead = 30 }) => JSON.stringify(await getCalendarAvailability(userId, daysAhead)),
            }),
            bookMeeting: tool({
                description: "Book a meeting when contact agrees to meet. Use contactEmail and contactName from context.",
                parameters: z.object({
                    startTime: z.string(),
                    endTime: z.string(),
                    attendeeEmail: z.string().email(),
                    attendeeName: z.string(),
                    notes: z.string().optional(),
                }),
                execute: async ({ startTime, endTime, attendeeEmail, attendeeName, notes }) =>
                    JSON.stringify(await bookMeeting(userId, startTime, endTime, attendeeEmail, attendeeName, notes)),
            }),
        } : undefined;

        // Use per-call API key instead of mutating process.env
        const googleProvider = createGoogleGenerativeAI({ apiKey });

        const generateOptions: any = {
            model: googleProvider(MODEL_REPLY),
            system: systemPrompt,
            prompt: "Generate a professional reply to the latest email.",
            maxTokens: 1500,
        };
        if (tools) {
            generateOptions.tools = tools;
            generateOptions.maxSteps = 5;
        }

        const result = await generateText(generateOptions);

        let responseText = result.text?.trim() || "";
        if (result.steps?.length) {
            responseText = result.steps[result.steps.length - 1].text?.trim() || responseText;
        }

        const sentiment = quickSentimentCheck(context.replyBody);
        return {
            subject: `Re: ${context.replySubject.replace(/^Re:\s*/i, "")}`,
            body: responseText,
            shouldReply: true,
            sentiment,
        };
    } catch (err: any) {
        console.error("AI agent error:", err.message);
        return getFallbackReply(context);
    }
}

function getFallbackReply(context: EmailContext): AgentResponse {
    const contactName = context.contactName || "there";
    return {
        subject: `Re: ${context.replySubject.replace(/^Re:\s*/i, "")}`,
        body: `Hi ${contactName},\n\nThank you for getting back to us! I've received your message and will review it shortly.\n\nBest regards`,
        shouldReply: true,
        sentiment: "neutral",
    };
}

export function quickSentimentCheck(emailBody: string): "positive" | "neutral" | "negative" | "urgent" {
    const lower = emailBody.toLowerCase();
    const unsubscribePatterns = ["unsubscribe", "remove me", "stop emailing", "opt out", "take me off", "not interested", "leave me alone"];
    const urgentPatterns = ["urgent", "asap", "emergency", "immediately"];
    const positivePatterns = ["interested", "tell me more", "sounds great", "yes", "definitely"];

    if (unsubscribePatterns.some((p) => lower.includes(p))) return "negative";
    if (urgentPatterns.some((p) => lower.includes(p))) return "urgent";
    if (positivePatterns.some((p) => lower.includes(p))) return "positive";
    return "neutral";
}
