"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.conversationRepository = void 0;
const db_1 = require("../db");
exports.conversationRepository = {
    async upsertConversation(input) {
        return db_1.prisma.conversation.upsert({
            where: {
                campaignId_gmailThreadId: {
                    campaignId: input.campaignId,
                    gmailThreadId: input.gmailThreadId,
                },
            },
            update: {
                lastMessageAt: input.lastMessageAt ?? new Date(),
                messageCount: { increment: 1 },
            },
            create: {
                ...input,
                lastMessageAt: input.lastMessageAt ?? new Date(),
                messageCount: 1,
            },
        });
    },
    addMessage(input) {
        return db_1.prisma.conversationMessage.create({ data: input });
    },
    findByCampaign(userId, campaignId, page, pageSize) {
        return Promise.all([
            db_1.prisma.conversation.findMany({
                where: { userId, campaignId },
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { lastMessageAt: "desc" },
            }),
            db_1.prisma.conversation.count({ where: { userId, campaignId } }),
        ]);
    },
    findDetail(userId, campaignId, conversationId) {
        return db_1.prisma.conversation.findFirst({
            where: { id: conversationId, userId, campaignId },
            include: { messages: { orderBy: { createdAt: "asc" } } },
        });
    },
    messageExists(gmailMessageId) {
        return db_1.prisma.conversationMessage.findFirst({ where: { gmailMessageId }, select: { id: true } });
    },
    incrementAutoReplies(conversationId) {
        return db_1.prisma.conversation.update({ where: { id: conversationId }, data: { autoRepliesSent: { increment: 1 } } });
    },
};
