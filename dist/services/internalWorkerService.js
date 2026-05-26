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
            include: { prompt: true, provider: true },
        });
        const calendarStatus = await calendarService_1.calendarService.status(userId);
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
                invite_url: campaign.inviteUrl ?? null,
                access_token: campaign.provider?.accessToken ?? null,
                refresh_token: campaign.provider?.refreshToken ?? null,
                token_expiry: campaign.provider?.expiresAt?.toISOString() ?? null,
            })),
        };
    },
    async conversations(campaignId) {
        const conversations = await db_1.prisma.conversation.findMany({ where: { campaignId, status: "active" } });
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
        const userId = input.user_id ?? conversation.userId;
        const campaignId = input.campaign_id ?? conversation.campaignId;
        await conversationRepository_1.conversationRepository.addMessage({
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
        await db_1.prisma.campaign.update({ where: { id: campaignId }, data: { repliesCount: { increment: 1 } } });
        return { success: true, conversation_id: conversation.id };
    },
    async recordAutoReply(input) {
        const conversation = await db_1.prisma.conversation.findUnique({ where: { id: input.conversation_id } });
        const userId = input.user_id ?? conversation?.userId ?? "";
        const campaignId = input.campaign_id ?? conversation?.campaignId ?? "";
        await conversationRepository_1.conversationRepository.addMessage({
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
                token_expiry: user.providers[0]?.expiresAt,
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
    async dueEnrollments() {
        const enrollments = await db_1.prisma.contactEnrollment.findMany({
            where: { status: "active", nextStepAt: { lte: new Date() } },
            include: {
                contact: true,
                campaign: {
                    include: {
                        provider: { select: { id: true, accessToken: true, refreshToken: true, expiresAt: true } },
                        steps: { include: { template: true }, orderBy: { stepNumber: "asc" } },
                    },
                },
            },
            orderBy: { nextStepAt: "asc" },
            take: 100,
        });
        return {
            enrollments: enrollments.map((e) => {
                const step = e.campaign.steps.find((s) => s.stepNumber === e.currentStep);
                return {
                    id: e.id,
                    campaign_id: e.campaignId,
                    contact_id: e.contactId,
                    current_step: e.currentStep,
                    gmail_thread_id: e.gmailThreadId,
                    total_steps: e.campaign.steps.length,
                    step: step ? {
                        step_number: step.stepNumber,
                        channel: step.channel,
                        delay_days: step.delayDays,
                        template_subject: step.template?.subject ?? "",
                        template_body: step.template?.body ?? "",
                    } : null,
                    contact: {
                        id: e.contact.id,
                        email: e.contact.email,
                        name: e.contact.name,
                        company: e.contact.company,
                        title: e.contact.title,
                        phone: e.contact.phone,
                        customFields: e.contact.customFields,
                    },
                    access_token: e.campaign.provider?.accessToken ?? null,
                    refresh_token: e.campaign.provider?.refreshToken ?? null,
                    token_expiry: e.campaign.provider?.expiresAt?.toISOString() ?? null,
                    provider_id: e.campaign.provider?.id ?? null,
                };
            }),
        };
    },
    async completeEnrollmentStep(input) {
        const enrollment = await db_1.prisma.contactEnrollment.findUnique({
            where: { id: input.enrollment_id },
            include: { campaign: { include: { steps: { orderBy: { stepNumber: "asc" } } } }, contact: true },
        });
        if (!enrollment)
            return { success: false };
        // Log the email
        if (input.success) {
            await db_1.prisma.emailLog.create({
                data: {
                    userId: enrollment.campaign.userId,
                    campaignId: enrollment.campaignId,
                    contactId: enrollment.contactId,
                    toEmail: enrollment.contact.email,
                    subject: input.subject,
                    body: input.body,
                    status: "sent",
                    gmailMessageId: input.gmail_message_id,
                    gmailThreadId: input.gmail_thread_id,
                    stepNumber: input.step_number,
                    enrollmentId: input.enrollment_id,
                    sentAt: new Date(),
                },
            });
            // Update campaign sent count
            await db_1.prisma.campaign.update({
                where: { id: enrollment.campaignId },
                data: { sentEmails: { increment: 1 }, processedEmails: { increment: 1 } },
            });
            // Upsert conversation for reply tracking
            if (input.gmail_thread_id) {
                await db_1.prisma.conversation.upsert({
                    where: { campaignId_gmailThreadId: { campaignId: enrollment.campaignId, gmailThreadId: input.gmail_thread_id } },
                    update: { lastMessageAt: new Date() },
                    create: {
                        userId: enrollment.campaign.userId,
                        campaignId: enrollment.campaignId,
                        contactEmail: enrollment.contact.email,
                        gmailThreadId: input.gmail_thread_id,
                        subject: input.subject,
                        lastMessageAt: new Date(),
                    },
                });
            }
        }
        else {
            await db_1.prisma.emailLog.create({
                data: {
                    userId: enrollment.campaign.userId,
                    campaignId: enrollment.campaignId,
                    contactId: enrollment.contactId,
                    toEmail: enrollment.contact.email,
                    subject: input.subject,
                    body: input.body,
                    status: "failed",
                    errorMessage: input.error,
                    stepNumber: input.step_number,
                    enrollmentId: input.enrollment_id,
                },
            });
            await db_1.prisma.campaign.update({
                where: { id: enrollment.campaignId },
                data: { failedEmails: { increment: 1 }, processedEmails: { increment: 1 } },
            });
        }
        // Advance enrollment
        const steps = enrollment.campaign.steps;
        const nextStep = steps.find((s) => s.stepNumber === input.step_number + 1);
        await db_1.prisma.contactEnrollment.update({
            where: { id: input.enrollment_id },
            data: {
                currentStep: nextStep ? nextStep.stepNumber : input.step_number,
                nextStepAt: nextStep ? new Date(Date.now() + nextStep.delayDays * 86400000) : null,
                status: nextStep ? "active" : "completed",
                gmailThreadId: input.gmail_thread_id ?? enrollment.gmailThreadId ?? undefined,
                updatedAt: new Date(),
            },
        });
        return { success: true };
    },
    async exitEnrollment(campaignId, contactEmail, reason) {
        await db_1.prisma.contactEnrollment.updateMany({
            where: { campaignId, contact: { email: contactEmail }, status: "active" },
            data: { status: "exited", exitedAt: new Date(), exitReason: reason, nextStepAt: null, updatedAt: new Date() },
        });
        return { success: true };
    },
    async enrollmentStats(campaignId) {
        const [stats, steps] = await Promise.all([
            db_1.prisma.contactEnrollment.groupBy({ by: ["status"], where: { campaignId }, _count: { id: true } }),
            db_1.prisma.campaignStep.findMany({
                where: { campaignId },
                include: { template: { select: { name: true } } },
                orderBy: { stepNumber: "asc" },
            }),
        ]);
        const stepStats = await Promise.all(steps.map(async (step) => {
            const [sent, failed, pending] = await Promise.all([
                db_1.prisma.emailLog.count({ where: { campaignId, stepNumber: step.stepNumber, status: "sent" } }),
                db_1.prisma.emailLog.count({ where: { campaignId, stepNumber: step.stepNumber, status: "failed" } }),
                db_1.prisma.contactEnrollment.count({ where: { campaignId, currentStep: step.stepNumber, status: "active" } }),
            ]);
            return { step_number: step.stepNumber, channel: step.channel, delay_days: step.delayDays, template_name: step.template?.name ?? null, sent, failed, pending };
        }));
        const statusMap = Object.fromEntries(stats.map((s) => [s.status, s._count.id]));
        return {
            total: Object.values(statusMap).reduce((a, b) => a + b, 0),
            active: statusMap.active ?? 0,
            completed: statusMap.completed ?? 0,
            exited: statusMap.exited ?? 0,
            steps: stepStats,
        };
    },
};
