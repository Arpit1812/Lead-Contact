import { schedules, task } from "@trigger.dev/sdk/v3";
import { getValidAccessToken } from "./utils/tokenRefresh";
import { sendEmail, getThread, extractEmailBody, getHeader } from "./utils/gmailSender";
import { generateAIReply, quickSentimentCheck, type EmailContext } from "./replyAgent";

interface UserWithToken {
    user_id: string;
    access_token: string;
    refresh_token: string;
    token_expiry: string;
}

interface Campaign {
    id: string;
    user_id: string;
    auto_reply_enabled: boolean;
    auto_reply_subject: string;
    auto_reply_body: string;
    max_replies_per_thread: number;
    prompt_id?: string;
    prompt_text?: string;
    cal_tools_enabled?: boolean;
    invite_url?: string;
    access_token?: string | null;
    refresh_token?: string | null;
    token_expiry?: string | null;
}

interface Conversation {
    id: string;
    gmail_thread_id: string;
    contact_email: string;
    auto_replies_sent: number;
    status: string;
}

const BACKEND_URL = process.env.BACKEND_URL || (() => { throw new Error("BACKEND_URL is required"); })();
const INTERNAL_SECRET = process.env.INTERNAL_SECRET ?? "";
const WEBHOOK_SECRET = process.env.TRIGGER_WEBHOOK_SECRET ?? "";

const internalHeaders = { "Content-Type": "application/json", "X-Internal-Secret": INTERNAL_SECRET };

export const scheduledReplyChecker = schedules.task({
    id: "scheduled-reply-checker",
    cron: "*/30 * * * *",
    run: async () => {
        console.log("Starting scheduled reply check...");
        let totalReplies = 0;
        let totalAutoReplies = 0;

        try {
            const usersWithCampaigns = await fetchUsersWithAutoReplyCampaigns();
            console.log(`Found ${usersWithCampaigns.length} users with auto-reply campaigns`);

            for (const userData of usersWithCampaigns) {
                try {
                    const campaigns = await fetchAutoReplyCampaigns(userData.user_id);
                    for (const campaign of campaigns) {
                        try {
                            // Use campaign-level provider token if available, fall back to user-level
                            const tokenSource = campaign.access_token
                                ? { accessToken: campaign.access_token, refreshToken: campaign.refresh_token ?? undefined, tokenExpiry: campaign.token_expiry ?? undefined }
                                : { accessToken: userData.access_token, refreshToken: userData.refresh_token, tokenExpiry: userData.token_expiry };
                            const tokenInfo = await getValidAccessToken(
                                tokenSource,
                                process.env.GOOGLE_CLIENT_ID!,
                                process.env.GOOGLE_CLIENT_SECRET!
                            );
                            const { replies, autoReplies } = await checkCampaignReplies(tokenInfo.token, campaign);
                            totalReplies += replies;
                            totalAutoReplies += autoReplies;
                        } catch (err: any) {
                            console.error(`Error checking campaign ${campaign.id}:`, err.message);
                        }
                    }
                } catch (err: any) {
                    console.error(`Error checking user ${userData.user_id}:`, err.message);
                }
            }

            console.log(`Reply check complete: ${totalReplies} replies, ${totalAutoReplies} auto-replies`);
            return { success: true, repliesFound: totalReplies, autoRepliesSent: totalAutoReplies };
        } catch (err: any) {
            console.error("Scheduled reply check failed:", err.message);
            throw err;
        }
    },
});

export const checkRepliesForUser = task({
    id: "check-replies-for-user",
    run: async (payload: { userId: string; accessToken: string; refreshToken?: string; tokenExpiry?: string }) => {
        const tokenInfo = await getValidAccessToken(
            { accessToken: payload.accessToken, refreshToken: payload.refreshToken, tokenExpiry: payload.tokenExpiry },
            process.env.GOOGLE_CLIENT_ID!,
            process.env.GOOGLE_CLIENT_SECRET!
        );
        const campaigns = await fetchAutoReplyCampaigns(payload.userId);
        let repliesFound = 0;
        let autoRepliesSent = 0;
        for (const campaign of campaigns) {
            const { replies, autoReplies } = await checkCampaignReplies(tokenInfo.token, campaign);
            repliesFound += replies;
            autoRepliesSent += autoReplies;
        }
        return { success: true, repliesFound, autoRepliesSent };
    },
});

async function checkCampaignReplies(accessToken: string, campaign: Campaign): Promise<{ replies: number; autoReplies: number }> {
    let replies = 0;
    let autoReplies = 0;

    try {
        const conversations = await fetchConversations(campaign.id);

        for (const conversation of conversations) {
            if (conversation.auto_replies_sent >= campaign.max_replies_per_thread) continue;

            const { thread, error } = await getThread(accessToken, conversation.gmail_thread_id);
            if (error || !thread) { console.error(`Error fetching thread ${conversation.gmail_thread_id}: ${error}`); continue; }

            const messages = thread.messages || [];

            for (const message of messages) {
                const fromHeader = getHeader(message, "From") || "";
                const messageId = message.id;

                if (!fromHeader.toLowerCase().includes(conversation.contact_email.toLowerCase())) continue;

                const processed = await checkMessageProcessed(messageId);
                if (processed) continue;

                replies++;
                const replySubject = getHeader(message, "Subject") || "";
                const replyBody = extractEmailBody(message);
                const internalDate = message.internalDate ? new Date(parseInt(message.internalDate)) : new Date();
                console.log(`[reply] Found new reply from ${conversation.contact_email} | subject: ${replySubject} | msgId: ${messageId}`);

                await recordReply({
                    conversation_id: conversation.id,
                    campaign_id: campaign.id,
                    gmail_message_id: messageId,
                    from_email: conversation.contact_email,
                    subject: replySubject,
                    body: replyBody,
                    sent_at: internalDate.toISOString(),
                });
                console.log(`[reply] Recorded reply from ${conversation.contact_email}`);
                await exitEnrollment(campaign.id, conversation.contact_email);

                if (!campaign.auto_reply_enabled) { console.log(`[reply] Auto-reply disabled for campaign ${campaign.id}, skipping`); continue; }
                if (conversation.auto_replies_sent >= campaign.max_replies_per_thread) { console.log(`[reply] Max replies (${campaign.max_replies_per_thread}) reached for ${conversation.contact_email}, skipping`); continue; }

                console.log(`[reply] Generating AI reply for ${conversation.contact_email}...`);
                const conversationHistory = await fetchConversationHistory(conversation.id);

                const emailContext: EmailContext = {
                    originalSubject: replySubject.replace(/^Re:\s*/i, ""),
                    contactEmail: conversation.contact_email,
                    userId: campaign.user_id,
                    replySubject,
                    replyBody,
                    conversationHistory,
                    campaignContext: campaign.auto_reply_body,
                    customPrompt: campaign.prompt_text,
                    calToolsEnabled: campaign.cal_tools_enabled ?? false,
                    inviteUrl: campaign.invite_url ?? undefined,
                };

                const aiResponse = await generateAIReply(emailContext);

                if (!aiResponse.shouldReply) {
                    console.log(`Skipping reply to ${conversation.contact_email} (sentiment: ${aiResponse.sentiment})`);
                    continue;
                }

                const originalMessageId = getHeader(message, "Message-ID");
                const sendResult = await sendEmail(accessToken, {
                    to: conversation.contact_email,
                    subject: aiResponse.subject,
                    body: aiResponse.body,
                    threadId: conversation.gmail_thread_id,
                    inReplyTo: originalMessageId,
                    references: originalMessageId,
                });

                console.log(`[reply] AI shouldReply=${aiResponse.shouldReply} sentiment=${aiResponse.sentiment}`);
                if (sendResult.success) {
                    autoReplies++;
                    console.log(`[reply] Auto-reply sent to ${conversation.contact_email} | subject: ${aiResponse.subject}`);
                    await recordAutoReply({
                        conversation_id: conversation.id,
                        campaign_id: campaign.id,
                        gmail_message_id: sendResult.messageId || "",
                        to_email: conversation.contact_email,
                        subject: aiResponse.subject,
                        body: aiResponse.body,
                    });
                } else {
                    console.error(`[reply] Failed to send auto-reply to ${conversation.contact_email}: ${sendResult.error}`);
                }
            }
        }
    } catch (err: any) {
        console.error(`Error checking campaign ${campaign.id}:`, err.message);
    }

    return { replies, autoReplies };
}

async function fetchUsersWithAutoReplyCampaigns(): Promise<UserWithToken[]> {
    try {
        const response = await fetch(`${BACKEND_URL}/api/internal/users-with-auto-reply`, { headers: internalHeaders });
        if (!response.ok) return [];
        const data = await response.json();
        return data.users || [];
    } catch { return []; }
}

async function fetchAutoReplyCampaigns(userId: string): Promise<Campaign[]> {
    try {
        const response = await fetch(`${BACKEND_URL}/api/internal/auto-reply-campaigns?user_id=${userId}`, { headers: internalHeaders });
        if (!response.ok) return [];
        const data = await response.json();
        return data.campaigns || [];
    } catch { return []; }
}

async function fetchConversations(campaignId: string): Promise<Conversation[]> {
    try {
        const response = await fetch(`${BACKEND_URL}/api/internal/conversations/${campaignId}`, { headers: internalHeaders });
        if (!response.ok) return [];
        const data = await response.json();
        return data.conversations || [];
    } catch { return []; }
}

async function checkMessageProcessed(gmailMessageId: string): Promise<boolean> {
    try {
        const response = await fetch(`${BACKEND_URL}/api/internal/message-exists/${gmailMessageId}`, { headers: internalHeaders });
        if (!response.ok) return false;
        const data = await response.json();
        return data.exists || false;
    } catch { return false; }
}

async function fetchConversationHistory(conversationId: string) {
    try {
        const response = await fetch(`${BACKEND_URL}/api/internal/conversation-history/${conversationId}`, { headers: internalHeaders });
        if (!response.ok) return [];
        const data = await response.json();
        return (data.messages || []).map((msg: any) => ({
            direction: msg.direction,
            subject: msg.subject || "",
            body: msg.body || "",
            isAutoReply: msg.is_auto_reply || false,
        }));
    } catch { return []; }
}

async function recordReply(data: {
    conversation_id: string;
    campaign_id: string;
    gmail_message_id: string;
    from_email: string;
    subject: string;
    body: string;
    sent_at: string;
}) {
    try {
        await fetch(`${BACKEND_URL}/api/internal/record-reply`, {
            method: "POST",
            headers: internalHeaders,
            body: JSON.stringify(data),
        });
    } catch (err) { console.error("Error recording reply:", err); }
}

async function exitEnrollment(campaignId: string, contactEmail: string) {
    try {
        await fetch(`${BACKEND_URL}/api/internal/exit-enrollment`, {
            method: "POST",
            headers: internalHeaders,
            body: JSON.stringify({ campaign_id: campaignId, contact_email: contactEmail, reason: "replied" }),
        });
    } catch (err) { console.error("Error exiting enrollment:", err); }
}

async function recordAutoReply(data: {
    conversation_id: string;
    campaign_id: string;
    gmail_message_id: string;
    to_email: string;
    subject: string;
    body: string;
}) {
    try {
        await fetch(`${BACKEND_URL}/api/internal/record-auto-reply`, {
            method: "POST",
            headers: internalHeaders,
            body: JSON.stringify(data),
        });
    } catch (err) { console.error("Error recording auto-reply:", err); }
}
