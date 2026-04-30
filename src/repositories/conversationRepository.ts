import { prisma } from "../db";

export const conversationRepository = {
  async upsertConversation(input: {
    userId: string;
    campaignId: string;
    emailLogId?: string | null;
    contactEmail: string;
    gmailThreadId: string;
    subject?: string | null;
    lastMessageAt?: Date | null;
  }) {
    return prisma.conversation.upsert({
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

  addMessage(input: {
    conversationId: string;
    userId: string;
    campaignId: string;
    gmailMessageId?: string | null;
    direction: string;
    fromEmail?: string | null;
    toEmail?: string | null;
    subject?: string | null;
    body?: string | null;
    isAutoReply?: boolean;
    sentAt?: Date | null;
  }) {
    return prisma.conversationMessage.create({ data: input });
  },

  findByCampaign(userId: string, campaignId: string, page: number, pageSize: number) {
    return Promise.all([
      prisma.conversation.findMany({
        where: { userId, campaignId },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { lastMessageAt: "desc" },
      }),
      prisma.conversation.count({ where: { userId, campaignId } }),
    ]);
  },

  findDetail(userId: string, campaignId: string, conversationId: string) {
    return prisma.conversation.findFirst({
      where: { id: conversationId, userId, campaignId },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
  },

  messageExists(gmailMessageId: string) {
    return prisma.conversationMessage.findFirst({ where: { gmailMessageId }, select: { id: true } });
  },

  incrementAutoReplies(conversationId: string) {
    return prisma.conversation.update({ where: { id: conversationId }, data: { autoRepliesSent: { increment: 1 } } });
  },
};
