"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.internalWorkerService = void 0;
const db_1 = require("../db");
const calendarService_1 = require("./calendarService");
const campaignRepository_1 = require("../repositories/campaignRepository");
const conversationRepository_1 = require("../repositories/conversationRepository");
exports.internalWorkerService = {
    async createEmailLog(input) {
        const log = await campaignRepository_1.campaignRepository.log({
            campaignId: input.campaign_id,
            userId: input.user_id,
            contactId: input.contact_id ?? null,
            templateId: input.template_id ?? null,
            toEmail: input.to_email,
            subject: input.subject ?? null,
            body: input.body ?? null,
            status: input.status ?? "queued",
            errorMessage: input.error_message ?? null,
            sentAt: input.sent_at ? new Date(input.sent_at) : null,
            gmailMessageId: input.gmail_message_id ?? null,
            gmailThreadId: input.gmail_thread_id ?? null,
        });
        if (input.status === "sent" && input.gmail_thread_id) {
            const conversation = await conversationRepository_1.conversationRepository.upsertConversation({
                userId: input.user_id,
                campaignId: input.campaign_id,
                emailLogId: log.id,
                contactEmail: input.to_email,
                gmailThreadId: input.gmail_thread_id,
                subject: input.subject,
                lastMessageAt: log.sentAt,
            });
            await conversationRepository_1.conversationRepository.addMessage({
                conversationId: conversation.id,
                userId: input.user_id,
                campaignId: input.campaign_id,
                gmailMessageId: input.gmail_message_id,
                direction: "outbound",
                fromEmail: "me",
                toEmail: input.to_email,
                subject: input.subject,
                body: input.body,
                sentAt: log.sentAt,
            });
        }
        return { success: true, log_id: log.id };
    },
    async autoReplyCampaigns(userId) {
        const campaigns = await db_1.prisma.campaign.findMany({
            where: {
                userId,
                autoReplyEnabled: true,
                status: { in: ["completed", "running"] },
            },
            include: { prompt: true },
        });
        const calendarStatus = await calendarService_1.calendarService.status(userId);
        return {
            campaigns: campaigns.map((campaign) => ({
                id: campaign.id,
                user_id: campaign.userId,
                prompt_id: campaign.promptId,
                prompt_text: campaign.prompt?.content ?? null,
                auto_reply_subject: campaign.autoReplySubject,
                auto_reply_body: campaign.autoReplyBody,
                max_replies_per_thread: campaign.maxRepliesPerThread,
                cal_tools_enabled: calendarStatus.cal_tools_enabled,
            })),
        };
    },
    async conversations(campaignId) {
        const conversations = await db_1.prisma.conversation.findMany({ where: { campaignId, status: "active" } });
        return { conversations };
    },
    async messageExists(gmailMessageId) {
        return { exists: Boolean(await conversationRepository_1.conversationRepository.messageExists(gmailMessageId)) };
    },
    async recordReply(input) {
        const conversation = input.conversation_id
            ? await db_1.prisma.conversation.findUnique({ where: { id: input.conversation_id } })
            : await conversationRepository_1.conversationRepository.upsertConversation({
                userId: input.user_id,
                campaignId: input.campaign_id,
                contactEmail: input.from_email,
                gmailThreadId: input.gmail_thread_id,
                subject: input.subject,
                lastMessageAt: input.sent_at ? new Date(input.sent_at) : new Date(),
            });
        if (!conversation)
            return { success: false };
        await conversationRepository_1.conversationRepository.addMessage({
            conversationId: conversation.id,
            userId: input.user_id,
            campaignId: input.campaign_id,
            gmailMessageId: input.gmail_message_id,
            direction: "inbound",
            fromEmail: input.from_email,
            toEmail: input.to_email ?? "me",
            subject: input.subject,
            body: input.body,
            sentAt: input.sent_at ? new Date(input.sent_at) : new Date(),
        });
        await db_1.prisma.campaign.update({ where: { id: input.campaign_id }, data: { repliesCount: { increment: 1 } } });
        return { success: true, conversation_id: conversation.id };
    },
    async recordAutoReply(input) {
        await conversationRepository_1.conversationRepository.addMessage({
            conversationId: input.conversation_id,
            userId: input.user_id,
            campaignId: input.campaign_id,
            gmailMessageId: input.gmail_message_id,
            direction: "outbound",
            fromEmail: input.from_email ?? "me",
            toEmail: input.to_email,
            subject: input.subject,
            body: input.body,
            isAutoReply: true,
            sentAt: input.sent_at ? new Date(input.sent_at) : new Date(),
        });
        await conversationRepository_1.conversationRepository.incrementAutoReplies(input.conversation_id);
        return { success: true };
    },
    async usersWithAutoReply() {
        const users = await db_1.prisma.user.findMany({
            where: { campaigns: { some: { autoReplyEnabled: true, status: { in: ["completed", "running"] } } } },
            include: { providers: { where: { name: "google" } } },
        });
        return {
            users: users
                .filter((user) => user.providers[0]?.accessToken)
                .map((user) => ({
                user_id: user.id,
                email: user.email,
                access_token: user.providers[0]?.accessToken,
                refresh_token: user.providers[0]?.refreshToken,
                expiry: user.providers[0]?.expiresAt,
            })),
        };
    },
    async conversationHistory(conversationId) {
        const messages = await db_1.prisma.conversationMessage.findMany({
            where: { conversationId },
            orderBy: { createdAt: "asc" },
        });
        return {
            messages: messages.map((message) => ({
                direction: message.direction,
                body: (message.body ?? "").slice(0, 500),
                from_email: message.fromEmail,
                to_email: message.toEmail,
                sent_at: message.sentAt ?? message.createdAt,
            })),
        };
    },
};
