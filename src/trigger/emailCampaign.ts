import { task } from "@trigger.dev/sdk/v3";
import { getValidAccessToken } from "./utils/tokenRefresh";
import { sendEmail, clearGmailCache } from "./utils/gmailSender";

interface CampaignPayload {
    campaignId: string;
    userId: string;
    csvSource: string;
    templateId: string;
    providerId: string;
    accessToken: string;
    refreshToken?: string;
    tokenExpiry?: string;
    backendUrl: string;
}

interface Contact {
    id: string;
    email: string;
    name?: string;
    company?: string;
    title?: string;
    phone?: string;
    custom_fields?: Record<string, any>;
    customFields?: Record<string, any>;
}

interface Template {
    id: string;
    subject: string;
    body: string;
}

export const sendEmailCampaign = task({
    id: "send-email-campaign",
    run: async (payload: CampaignPayload) => {
        if (!payload?.campaignId) throw new Error(`Invalid payload: ${JSON.stringify(payload)}`);
        console.log(`Starting campaign: ${payload.campaignId}`);

        let totalSent = 0;
        let totalFailed = 0;
        let totalContacts = 0;

        try {
            await updateCampaignStatus(payload.backendUrl, payload.campaignId, "running");

            let tokenInfo = await getValidAccessToken(
                { accessToken: payload.accessToken, refreshToken: payload.refreshToken, tokenExpiry: payload.tokenExpiry },
                process.env.GOOGLE_CLIENT_ID!,
                process.env.GOOGLE_CLIENT_SECRET!
            );

            const template = await fetchTemplate(payload.backendUrl, payload.userId, payload.templateId);
            console.log(`Using template: ${template.subject}`);

            const pageSize = 50;
            let page = 1;
            let hasMore = true;

            while (hasMore) {
                const { contacts, total } = await fetchContactsPage(payload.backendUrl, payload.userId, payload.csvSource, page, pageSize);

                if (page === 1) {
                    totalContacts = total;
                    console.log(`Total contacts: ${totalContacts}`);
                }
                if (contacts.length === 0) { hasMore = false; break; }

                for (const contact of contacts) {
                    try {
                        if ((totalSent + totalFailed) > 0 && (totalSent + totalFailed) % 20 === 0) {
                            const newTokenInfo = await getValidAccessToken(
                                { accessToken: tokenInfo.token, refreshToken: payload.refreshToken, tokenExpiry: tokenInfo.expiry },
                                process.env.GOOGLE_CLIENT_ID!,
                                process.env.GOOGLE_CLIENT_SECRET!
                            );
                            if (newTokenInfo.token !== tokenInfo.token) {
                                clearGmailCache();
                                tokenInfo = newTokenInfo;
                                await persistRefreshedToken(payload.backendUrl, payload.userId, payload.providerId, newTokenInfo.token, newTokenInfo.expiry);
                                console.log(`Token refreshed at email ${totalSent + totalFailed}`);
                            }
                        }

                        const subject = personalizeText(template.subject, contact);
                        const body = personalizeText(template.body, contact);

                        const result = await sendEmail(tokenInfo.token, { to: contact.email, subject, body });

                        if (result.success) {
                            totalSent++;
                            await logEmail(payload.backendUrl, {
                                campaign_id: payload.campaignId,
                                user_id: payload.userId,
                                contact_id: contact.id,
                                template_id: payload.templateId,
                                to_email: contact.email,
                                subject,
                                body,
                                status: "sent",
                                sent_at: new Date().toISOString(),
                                gmail_message_id: result.messageId,
                                gmail_thread_id: result.threadId,
                            });
                        } else {
                            totalFailed++;
                            await logEmail(payload.backendUrl, {
                                campaign_id: payload.campaignId,
                                user_id: payload.userId,
                                contact_id: contact.id,
                                template_id: payload.templateId,
                                to_email: contact.email,
                                subject,
                                body,
                                status: "failed",
                                error_message: result.error,
                            });
                        }

                        await delay(300);
                    } catch (err: any) {
                        totalFailed++;
                        await logEmail(payload.backendUrl, {
                            campaign_id: payload.campaignId,
                            user_id: payload.userId,
                            contact_id: contact.id,
                            template_id: payload.templateId,
                            to_email: contact.email,
                            subject: template.subject,
                            body: template.body,
                            status: "failed",
                            error_message: err.message,
                        });
                    }
                }

                await updateCampaignProgress(payload.backendUrl, payload.campaignId, {
                    processed: totalSent + totalFailed,
                    sent: totalSent,
                    failed: totalFailed,
                });

                hasMore = contacts.length === pageSize;
                page++;
                await delay(1000);
            }

            await updateCampaignStatus(payload.backendUrl, payload.campaignId, "completed");
            return { success: true, sent: totalSent, failed: totalFailed, total: totalContacts };

        } catch (err: any) {
            await updateCampaignStatus(payload.backendUrl, payload.campaignId, "failed", err.message);
            throw err;
        }
    },
});

function delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function personalizeText(text: string, contact: Contact): string {
    let result = text;
    result = result.replace(/\{\{name\}\}/gi, contact.name || contact.email.split("@")[0]);
    result = result.replace(/\{\{email\}\}/gi, contact.email);
    result = result.replace(/\{\{company\}\}/gi, contact.company || "");
    result = result.replace(/\{\{title\}\}/gi, contact.title || "");
    result = result.replace(/\{\{phone\}\}/gi, contact.phone || "");

    const customFields = contact.custom_fields ?? contact.customFields ?? {};
    for (const [key, value] of Object.entries(customFields)) {
        result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, "gi"), String(value ?? ""));
    }
    // Clear any remaining unmatched placeholders
    result = result.replace(/\{\{[^}]+\}\}/g, "");
    return result;
}

async function fetchContactsPage(backendUrl: string, userId: string, csvSource: string, page: number, pageSize: number) {
    const secret = process.env.INTERNAL_SECRET ?? "";
    const response = await fetch(
        `${backendUrl}/api/contacts/by-source/${encodeURIComponent(csvSource)}?page=${page}&page_size=${pageSize}`,
        { headers: { "X-Internal-Secret": secret } }
    );
    if (!response.ok) throw new Error(`Failed to fetch contacts: ${response.statusText}`);
    const data = await response.json();
    return { contacts: (data.contacts || []) as Contact[], total: data.total || 0 };
}

async function fetchTemplate(backendUrl: string, _userId: string, templateId: string): Promise<Template> {
    const secret = process.env.INTERNAL_SECRET ?? "";
    const response = await fetch(`${backendUrl}/api/templates/${templateId}`, { headers: { "X-Internal-Secret": secret } });
    if (!response.ok) throw new Error(`Failed to fetch template: ${response.statusText}`);
    const data = await response.json();
    return data.template;
}

async function updateCampaignStatus(backendUrl: string, campaignId: string, status: string, errorMessage?: string) {
    const secret = process.env.TRIGGER_WEBHOOK_SECRET ?? "";
    try {
        await fetch(`${backendUrl}/api/webhooks/trigger/campaign-status`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Trigger-Secret": secret },
            body: JSON.stringify({ campaign_id: campaignId, status, error_message: errorMessage }),
        });
    } catch (err) { console.error("Failed to update campaign status:", err); }
}

async function updateCampaignProgress(backendUrl: string, campaignId: string, progress: { processed: number; sent: number; failed: number }) {
    const secret = process.env.TRIGGER_WEBHOOK_SECRET ?? "";
    try {
        await fetch(`${backendUrl}/api/webhooks/trigger/campaign-progress`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Trigger-Secret": secret },
            body: JSON.stringify({ campaign_id: campaignId, ...progress }),
        });
    } catch (err) { console.error("Failed to update campaign progress:", err); }
}

async function logEmail(backendUrl: string, data: Record<string, any>) {
    const secret = process.env.INTERNAL_SECRET ?? "";
    try {
        await fetch(`${backendUrl}/api/internal/email-logs`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Internal-Secret": secret },
            body: JSON.stringify(data),
        });
    } catch (err) { console.error("Failed to log email:", err); }
}

async function persistRefreshedToken(backendUrl: string, userId: string, providerId: string, accessToken: string, expiry: string) {
    const secret = process.env.INTERNAL_SECRET ?? "";
    try {
        await fetch(`${backendUrl}/api/internal/refresh-token`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Internal-Secret": secret },
            body: JSON.stringify({ user_id: userId, provider_id: providerId, access_token: accessToken, token_expiry: expiry }),
        });
    } catch (err) { console.error("Failed to persist refreshed token:", err); }
}
