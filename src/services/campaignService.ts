import { env } from "../config/env";
import { gmailClient } from "../integrations/gmailClient";
import { triggerClient } from "../integrations/triggerClient";
import { campaignRepository } from "../repositories/campaignRepository";
import { contactRepository } from "../repositories/contactRepository";
import { conversationRepository } from "../repositories/conversationRepository";
import { templateRepository } from "../repositories/templateRepository";
import { gmailTokenService } from "./gmailTokenService";
import { contactTemplateValues, renderTemplate } from "../utils/template";
import { HttpError } from "../utils/http";

function serializeCampaign(campaign: Awaited<ReturnType<typeof campaignRepository.create>>) {
  return {
    id: campaign.id,
    name: campaign.name,
    status: campaign.status,
    csv_source: campaign.csvSource ?? "",
    total_contacts: campaign.totalEmails,
    processed: campaign.processedEmails,
    sent: campaign.sentEmails,
    failed: campaign.failedEmails,
    replies_count: campaign.repliesCount,
    trigger_run_id: campaign.triggerRunId,
    error_message: campaign.errorMessage,
    created_at: campaign.createdAt,
    updated_at: campaign.updatedAt,
    started_at: campaign.startedAt,
    completed_at: campaign.completedAt,
    auto_reply_enabled: campaign.autoReplyEnabled,
    auto_reply_subject: campaign.autoReplySubject,
    auto_reply_body: campaign.autoReplyBody,
    max_replies_per_thread: campaign.maxRepliesPerThread,
    invite_url: (campaign as any).inviteUrl ?? null,
    prompt_id: campaign.promptId ?? "",
  };
}

function serializeLog(log: Awaited<ReturnType<typeof campaignRepository.log>>) {
  return {
    id: log.id,
    campaign_id: log.campaignId,
    contact_id: log.contactId,
    template_id: log.templateId,
    to_email: log.toEmail,
    subject: log.subject,
    body: log.body,
    status: log.status,
    sent_at: log.sentAt,
    created_at: log.createdAt,
    error_message: log.errorMessage,
    gmail_message_id: log.gmailMessageId,
    gmail_thread_id: log.gmailThreadId,
    reply_count: log.replyCount,
  };
}

export const campaignService = {
  async send(
    userId: string,
    input: { csv_source: string; template_id: string; prompt_id?: string | null; name?: string | null; invite_url?: string | null; auto_reply_enabled?: boolean; max_replies_per_thread?: number },
  ) {
    const template = await templateRepository.findOwned(userId, input.template_id);
    if (!template) throw new HttpError(404, "Template not found");

    const contacts = await contactRepository.findBySource(userId, input.csv_source);
    if (contacts.length === 0) throw new HttpError(400, "No contacts found for selected CSV source");

    const provider = await gmailTokenService.getValidAccessToken(userId);
    const campaign = await campaignRepository.create({
      userId,
      name: input.name ?? `${input.csv_source} campaign`,
      csvSource: input.csv_source,
      templateId: input.template_id,
      promptId: input.prompt_id ?? null,
      inviteUrl: input.invite_url ?? null,
      autoReplyEnabled: input.auto_reply_enabled ?? false,
      maxRepliesPerThread: input.max_replies_per_thread ?? 3,
      status: env.campaignDeliveryMode === "trigger" ? "queued" : "running",
      totalEmails: contacts.length,
      startedAt: env.campaignDeliveryMode === "trigger" ? null : new Date(),
    });

    if (env.campaignDeliveryMode === "trigger") {
      const trigger = await triggerClient.triggerCampaign({
        campaignId: campaign.id,
        userId,
        csvSource: input.csv_source,
        templateId: input.template_id,
        accessToken: provider.accessToken!,
        refreshToken: provider.refreshToken,
        tokenExpiry: provider.expiresAt?.toISOString() ?? null,
        backendUrl: env.backendUrl,
      });
      if (trigger.runId) {
        await campaignRepository.update(campaign.id, { triggerRunId: trigger.runId });
      }
      return {
        success: true,
        message: "Campaign queued successfully",
        campaign_id: campaign.id,
        total: contacts.length,
        trigger_run_id: trigger.runId ?? null,
      };
    }

    let sentCount = 0;
    let failedCount = 0;
    let firstFailureMessage: string | null = null;

    for (const contact of contacts) {
      const values = contactTemplateValues(contact);
      const subject = renderTemplate(template.subject, values);
      const body = renderTemplate(template.body, values);
      try {
        const result = await gmailClient.sendHtmlEmail(provider.accessToken!, contact.email, subject, body);
        sentCount += 1;
        const log = await campaignRepository.log({
          userId,
          campaignId: campaign.id,
          contactId: contact.id,
          templateId: template.id,
          toEmail: contact.email,
          subject,
          body,
          status: "sent",
          sentAt: new Date(),
          gmailMessageId: result.id ?? null,
          gmailThreadId: result.threadId ?? null,
        });
        if (result.threadId) {
          await conversationRepository.upsertConversation({
            userId,
            campaignId: campaign.id,
            emailLogId: log.id,
            contactEmail: contact.email,
            gmailThreadId: result.threadId,
            subject,
            lastMessageAt: log.sentAt,
          });
        }
      } catch (error) {
        failedCount += 1;
        const failureMessage = error instanceof Error ? error.message : "Unknown Gmail send error";
        if (!firstFailureMessage) {
          firstFailureMessage = failureMessage;
        }
        await campaignRepository.log({
          userId,
          campaignId: campaign.id,
          contactId: contact.id,
          templateId: template.id,
          toEmail: contact.email,
          subject,
          body,
          status: "failed",
          errorMessage: failureMessage,
        });
      }
    }

    const updated = await campaignRepository.update(campaign.id, {
      status: failedCount === contacts.length ? "failed" : "completed",
      processedEmails: contacts.length,
      sentEmails: sentCount,
      failedEmails: failedCount,
      errorMessage: failedCount > 0 ? firstFailureMessage : null,
      completedAt: new Date(),
    });

    return {
      success: sentCount > 0,
      message:
        failedCount === 0
          ? "Campaign sent successfully"
          : `Campaign processed with failures (${sentCount}/${contacts.length} sent)`,
      campaign_id: campaign.id,
      total: contacts.length,
      sent: sentCount,
      failed: failedCount,
      campaign: serializeCampaign(updated),
    };
  },

  async list(userId: string, page: number, pageSize: number, status?: string) {
    const [campaigns, total] = await campaignRepository.list(userId, page, pageSize, status);
    return { campaigns: campaigns.map(serializeCampaign), total, page, page_size: pageSize };
  },

  async createDraft(
    userId: string,
    input: { name: string; csv_source?: string; template_id?: string; prompt_id?: string },
  ) {
    await gmailTokenService.getValidAccessToken(userId);
    return serializeCampaign(
      await campaignRepository.create({
        userId,
        name: input.name,
        csvSource: input.csv_source,
        templateId: input.template_id,
        promptId: input.prompt_id,
      }),
    );
  },

  async logs(userId: string, page: number, pageSize: number, status?: string, campaignId?: string) {
    const [logs, total] = await campaignRepository.listLogs(userId, page, pageSize, status, campaignId);
    return { logs: logs.map(serializeLog), total, page, page_size: pageSize };
  },

  async detail(userId: string, campaignId: string) {
    const campaign = await campaignRepository.findOwned(userId, campaignId);
    if (!campaign) throw new HttpError(404, "Campaign not found");
    return { campaign: serializeCampaign(campaign) };
  },

  async preview(userId: string, input: { csv_source: string; template_id: string }) {
    const template = await templateRepository.findOwned(userId, input.template_id);
    const contact = await contactRepository.findFirstBySource(userId, input.csv_source);
    if (!template || !contact) throw new HttpError(400, "Missing template or contacts for preview");
    const values = contactTemplateValues(contact);
    return {
      to: contact.email,
      contact_name: contact.name,
      template_name: template.name,
      subject: renderTemplate(template.subject, values),
      body: renderTemplate(template.body, values),
    };
  },

  async stats(userId: string, campaignId: string) {
    const campaign = await campaignRepository.findOwned(userId, campaignId);
    if (!campaign) throw new HttpError(404, "Campaign not found");
    return {
      campaign_id: campaign.id,
      total: campaign.totalEmails,
      sent: campaign.sentEmails,
      failed: campaign.failedEmails,
      pending: Math.max(campaign.totalEmails - campaign.processedEmails, 0),
      total_emails: campaign.totalEmails,
      sent_emails: campaign.sentEmails,
      failed_emails: campaign.failedEmails,
    };
  },

  async getAutoReply(userId: string, campaignId: string) {
    const campaign = await campaignRepository.findOwned(userId, campaignId);
    if (!campaign) throw new HttpError(404, "Campaign not found");
    return {
      enabled: campaign.autoReplyEnabled,
      auto_reply_enabled: campaign.autoReplyEnabled,
      subject: campaign.autoReplySubject,
      body: campaign.autoReplyBody,
      max_replies: campaign.maxRepliesPerThread,
      max_replies_per_thread: campaign.maxRepliesPerThread,
      invite_url: (campaign as any).inviteUrl ?? null,
      prompt_id: campaign.promptId ?? "",
    };
  },

  async updateAutoReply(
    userId: string,
    campaignId: string,
    input: { enabled?: boolean; subject?: string; body?: string; max_replies?: number; prompt_id?: string | null; invite_url?: string | null },
  ) {
    const campaign = await campaignRepository.findOwned(userId, campaignId);
    if (!campaign) throw new HttpError(404, "Campaign not found");
    const updated = await campaignRepository.update(campaignId, {
      autoReplyEnabled: input.enabled ?? campaign.autoReplyEnabled,
      autoReplySubject: input.subject ?? campaign.autoReplySubject,
      autoReplyBody: input.body ?? campaign.autoReplyBody,
      maxRepliesPerThread: input.max_replies ?? campaign.maxRepliesPerThread,
      promptId: input.prompt_id === "" ? null : input.prompt_id,
      inviteUrl: input.invite_url === "" ? null : (input.invite_url ?? (campaign as any).inviteUrl),
    });
    return this.getAutoReply(userId, updated.id);
  },

  async conversations(userId: string, campaignId: string, page: number, pageSize: number) {
    const campaign = await campaignRepository.findOwned(userId, campaignId);
    if (!campaign) throw new HttpError(404, "Campaign not found");
    const [conversations, total] = await conversationRepository.findByCampaign(userId, campaignId, page, pageSize);
    return {
      conversations: conversations.map((conversation) => ({
        id: conversation.id,
        contact_email: conversation.contactEmail,
        gmail_thread_id: conversation.gmailThreadId,
        status: conversation.status,
        message_count: conversation.messageCount,
        auto_replies_sent: conversation.autoRepliesSent,
        last_message_at: conversation.lastMessageAt,
      })),
      total,
      page,
      page_size: pageSize,
    };
  },

  async conversationDetail(userId: string, campaignId: string, conversationId: string) {
    const conversation = await conversationRepository.findDetail(userId, campaignId, conversationId);
    if (!conversation) throw new HttpError(404, "Conversation not found");
    return {
      conversation,
      messages: conversation.messages.map((message) => ({
        id: message.id,
        direction: message.direction,
        from_email: message.fromEmail,
        to_email: message.toEmail,
        subject: message.subject,
        body: message.body,
        is_auto_reply: message.isAutoReply,
        sent_at: message.sentAt ?? message.createdAt,
      })),
    };
  },
};
