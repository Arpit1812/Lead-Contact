"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.campaignService = void 0;
const campaignRepository_1 = require("../repositories/campaignRepository");
const contactRepository_1 = require("../repositories/contactRepository");
const conversationRepository_1 = require("../repositories/conversationRepository");
const templateRepository_1 = require("../repositories/templateRepository");
const gmailTokenService_1 = require("./gmailTokenService");
const template_1 = require("../utils/template");
const http_1 = require("../utils/http");
const db_1 = require("../db");
const internalWorkerService_1 = require("./internalWorkerService");
function serializeCampaign(campaign) {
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
        invite_url: campaign.inviteUrl ?? null,
        prompt_id: campaign.promptId ?? "",
    };
}
function serializeLog(log) {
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
exports.campaignService = {
    async send(userId, input) {
        if (!input.steps || input.steps.length === 0)
            throw new http_1.HttpError(400, "At least one step is required");
        const contacts = await contactRepository_1.contactRepository.findBySource(userId, input.csv_source);
        if (contacts.length === 0)
            throw new http_1.HttpError(400, "No contacts found for selected CSV source");
        const provider = await gmailTokenService_1.gmailTokenService.getValidAccessToken(userId, input.provider_id);
        const campaign = await campaignRepository_1.campaignRepository.create({
            userId,
            name: input.name ?? `${input.csv_source} campaign`,
            csvSource: input.csv_source,
            templateId: input.steps[0]?.template_id ?? null,
            promptId: input.prompt_id ?? null,
            providerId: provider.id,
            inviteUrl: input.invite_url ?? null,
            autoReplyEnabled: input.auto_reply_enabled ?? false,
            maxRepliesPerThread: input.max_replies_per_thread ?? 3,
            status: "running",
            totalEmails: contacts.length,
            startedAt: new Date(),
        });
        // Create steps
        await db_1.prisma.campaignStep.createMany({
            data: input.steps.map((s) => ({
                campaignId: campaign.id,
                stepNumber: s.step_number,
                delayDays: s.delay_days,
                channel: s.channel,
                templateId: s.template_id || null,
            })),
        });
        // Enroll all contacts — step 1 fires immediately (nextStepAt = now)
        await db_1.prisma.contactEnrollment.createMany({
            data: contacts.map((c) => ({
                campaignId: campaign.id,
                contactId: c.id,
                currentStep: 1,
                nextStepAt: new Date(),
                status: "active",
            })),
            skipDuplicates: true,
        });
        return {
            success: true,
            message: "Campaign launched — sequence processor will begin sending shortly",
            campaign_id: campaign.id,
            total: contacts.length,
            steps: input.steps.length,
        };
    },
    async list(userId, page, pageSize, status) {
        const [campaigns, total] = await campaignRepository_1.campaignRepository.list(userId, page, pageSize, status);
        return { campaigns: campaigns.map(serializeCampaign), total, page, page_size: pageSize };
    },
    async createDraft(userId, input) {
        await gmailTokenService_1.gmailTokenService.getValidAccessToken(userId);
        return serializeCampaign(await campaignRepository_1.campaignRepository.create({
            userId,
            name: input.name,
            csvSource: input.csv_source,
            templateId: input.template_id,
            promptId: input.prompt_id,
        }));
    },
    async logs(userId, page, pageSize, status, campaignId) {
        const [logs, total] = await campaignRepository_1.campaignRepository.listLogs(userId, page, pageSize, status, campaignId);
        return { logs: logs.map(serializeLog), total, page, page_size: pageSize };
    },
    async detail(userId, campaignId) {
        const campaign = await campaignRepository_1.campaignRepository.findOwned(userId, campaignId);
        if (!campaign)
            throw new http_1.HttpError(404, "Campaign not found");
        return { campaign: serializeCampaign(campaign) };
    },
    async preview(userId, input) {
        const template = await templateRepository_1.templateRepository.findOwned(userId, input.template_id);
        const contact = await contactRepository_1.contactRepository.findFirstBySource(userId, input.csv_source);
        if (!template || !contact)
            throw new http_1.HttpError(400, "Missing template or contacts for preview");
        const values = (0, template_1.contactTemplateValues)(contact);
        return {
            to: contact.email,
            contact_name: contact.name,
            template_name: template.name,
            subject: (0, template_1.renderTemplate)(template.subject, values),
            body: (0, template_1.renderTemplate)(template.body, values),
        };
    },
    async stats(userId, campaignId) {
        const campaign = await campaignRepository_1.campaignRepository.findOwned(userId, campaignId);
        if (!campaign)
            throw new http_1.HttpError(404, "Campaign not found");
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
    async getAutoReply(userId, campaignId) {
        const campaign = await campaignRepository_1.campaignRepository.findOwned(userId, campaignId);
        if (!campaign)
            throw new http_1.HttpError(404, "Campaign not found");
        return {
            enabled: campaign.autoReplyEnabled,
            auto_reply_enabled: campaign.autoReplyEnabled,
            subject: campaign.autoReplySubject,
            body: campaign.autoReplyBody,
            max_replies: campaign.maxRepliesPerThread,
            max_replies_per_thread: campaign.maxRepliesPerThread,
            invite_url: campaign.inviteUrl ?? null,
            prompt_id: campaign.promptId ?? "",
        };
    },
    async updateAutoReply(userId, campaignId, input) {
        const campaign = await campaignRepository_1.campaignRepository.findOwned(userId, campaignId);
        if (!campaign)
            throw new http_1.HttpError(404, "Campaign not found");
        const updated = await campaignRepository_1.campaignRepository.update(campaignId, {
            autoReplyEnabled: input.enabled ?? campaign.autoReplyEnabled,
            autoReplySubject: input.subject ?? campaign.autoReplySubject,
            autoReplyBody: input.body ?? campaign.autoReplyBody,
            maxRepliesPerThread: input.max_replies ?? campaign.maxRepliesPerThread,
            promptId: input.prompt_id === "" ? null : input.prompt_id,
            inviteUrl: input.invite_url === "" ? null : (input.invite_url ?? campaign.inviteUrl),
        });
        return this.getAutoReply(userId, updated.id);
    },
    async conversations(userId, campaignId, page, pageSize) {
        const campaign = await campaignRepository_1.campaignRepository.findOwned(userId, campaignId);
        if (!campaign)
            throw new http_1.HttpError(404, "Campaign not found");
        const [conversations, total] = await conversationRepository_1.conversationRepository.findByCampaign(userId, campaignId, page, pageSize);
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
    async steps(userId, campaignId) {
        const campaign = await campaignRepository_1.campaignRepository.findOwned(userId, campaignId);
        if (!campaign)
            throw new http_1.HttpError(404, "Campaign not found");
        const steps = await db_1.prisma.campaignStep.findMany({
            where: { campaignId },
            include: { template: { select: { id: true, name: true } } },
            orderBy: { stepNumber: "asc" },
        });
        return { steps };
    },
    async enrollmentStats(userId, campaignId) {
        const campaign = await campaignRepository_1.campaignRepository.findOwned(userId, campaignId);
        if (!campaign)
            throw new http_1.HttpError(404, "Campaign not found");
        return internalWorkerService_1.internalWorkerService.enrollmentStats(campaignId);
    },
    async conversationDetail(userId, campaignId, conversationId) {
        const conversation = await conversationRepository_1.conversationRepository.findDetail(userId, campaignId, conversationId);
        if (!conversation)
            throw new http_1.HttpError(404, "Conversation not found");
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
