import { prisma } from "../db";
import { calendarService } from "./calendarService";
import { campaignRepository } from "../repositories/campaignRepository";
import { conversationRepository } from "../repositories/conversationRepository";

export const internalWorkerService = {
  async createEmailLog(input: {
    campaign_id: string;
    user_id: string;
    contact_id?: string | null;
    template_id?: string | null;
    to_email: string;
    subject?: string | null;
    body?: string | null;
    status?: string;
    error_message?: string | null;
    sent_at?: string | null;
    gmail_message_id?: string | null;
    gmail_thread_id?: string | null;
  }) {
    const log = await campaignRepository.log({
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
      const conversation = await conversationRepository.upsertConversation({
        userId: input.user_id,
        campaignId: input.campaign_id,
        emailLogId: log.id,
        contactEmail: input.to_email,
        gmailThreadId: input.gmail_thread_id,
        subject: input.subject,
        lastMessageAt: log.sentAt,
      });
      await conversationRepository.addMessage({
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

  async autoReplyCampaigns(userId: string) {
    const campaigns = await prisma.campaign.findMany({
      where: {
        userId,
        autoReplyEnabled: true,
        status: { in: ["completed", "running"] },
      },
      include: { prompt: true },
    });
    const calendarStatus = await calendarService.status(userId);
    return {
      campaigns: campaigns.map((campaign) => ({
        id: campaign.id,
        user_id: campaign.userId,
        prompt_id: campaign.promptId,
        prompt_text: campaign.prompt?.content ?? null,
        auto_reply_enabled: campaign.autoReplyEnabled,
        auto_reply_subject: campaign.autoReplySubject,
        auto_reply_body: campaign.autoReplyBody,
        max_replies_per_thread: campaign.maxRepliesPerThread,
        cal_tools_enabled: calendarStatus.cal_tools_enabled,
        invite_url: (campaign as any).inviteUrl ?? null,
      })),
    };
  },

  async conversations(campaignId: string) {
    const conversations = await prisma.conversation.findMany({ where: { campaignId, status: "active" } });
    return {
      conversations: conversations.map((c) => ({
        id: c.id,
        gmail_thread_id: c.gmailThreadId,
        contact_email: c.contactEmail,
        auto_replies_sent: c.autoRepliesSent,
        status: c.status,
      })),
    };
  },

  async messageExists(gmailMessageId: string) {
    return { exists: Boolean(await conversationRepository.messageExists(gmailMessageId)) };
  },

  async recordReply(input: {
    campaign_id: string;
    user_id: string;
    conversation_id?: string;
    gmail_thread_id: string;
    gmail_message_id: string;
    from_email: string;
    to_email?: string;
    subject?: string;
    body?: string;
    sent_at?: string;
  }) {
    const conversation =
      input.conversation_id
        ? await prisma.conversation.findUnique({ where: { id: input.conversation_id } })
        : await conversationRepository.upsertConversation({
            userId: input.user_id,
            campaignId: input.campaign_id,
            contactEmail: input.from_email,
            gmailThreadId: input.gmail_thread_id,
            subject: input.subject,
            lastMessageAt: input.sent_at ? new Date(input.sent_at) : new Date(),
          });
    if (!conversation) return { success: false };

    const userId = input.user_id ?? conversation.userId;
    const campaignId = input.campaign_id ?? conversation.campaignId;
    await conversationRepository.addMessage({
      conversationId: conversation.id,
      userId,
      campaignId,
      gmailMessageId: input.gmail_message_id,
      direction: "inbound",
      fromEmail: input.from_email,
      toEmail: input.to_email ?? "me",
      subject: input.subject,
      body: input.body,
      sentAt: input.sent_at ? new Date(input.sent_at) : new Date(),
    });
    await prisma.campaign.update({ where: { id: campaignId }, data: { repliesCount: { increment: 1 } } });
    return { success: true, conversation_id: conversation.id };
  },

  async recordAutoReply(input: {
    conversation_id: string;
    user_id?: string;
    campaign_id?: string;
    gmail_message_id?: string;
    from_email?: string;
    to_email?: string;
    subject?: string;
    body?: string;
    sent_at?: string;
  }) {
    const conversation = await prisma.conversation.findUnique({ where: { id: input.conversation_id } });
    const userId = input.user_id ?? conversation?.userId ?? "";
    const campaignId = input.campaign_id ?? conversation?.campaignId ?? "";
    await conversationRepository.addMessage({
      conversationId: input.conversation_id,
      userId,
      campaignId,
      gmailMessageId: input.gmail_message_id,
      direction: "outbound",
      fromEmail: input.from_email ?? "me",
      toEmail: input.to_email,
      subject: input.subject,
      body: input.body,
      isAutoReply: true,
      sentAt: input.sent_at ? new Date(input.sent_at) : new Date(),
    });
    await conversationRepository.incrementAutoReplies(input.conversation_id);
    return { success: true };
  },

  async usersWithAutoReply() {
    const users = await prisma.user.findMany({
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
          token_expiry: user.providers[0]?.expiresAt,
        })),
    };
  },

  async conversationHistory(conversationId: string) {
    const messages = await prisma.conversationMessage.findMany({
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
