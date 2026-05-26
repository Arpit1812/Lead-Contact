"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sequenceProcessor = void 0;
const v3_1 = require("@trigger.dev/sdk/v3");
const tokenRefresh_1 = require("./utils/tokenRefresh");
const gmailSender_1 = require("./utils/gmailSender");
const personalize_1 = require("./utils/personalize");
const BACKEND_URL = process.env.BACKEND_URL || (() => { throw new Error("BACKEND_URL is required"); })();
const INTERNAL_SECRET = process.env.INTERNAL_SECRET ?? "";
const internalHeaders = { "Content-Type": "application/json", "X-Internal-Secret": INTERNAL_SECRET };
exports.sequenceProcessor = v3_1.schedules.task({
    id: "sequence-processor",
    cron: "*/15 * * * *",
    run: async () => {
        console.log("Starting sequence processor...");
        const { enrollments } = await fetchDueEnrollments();
        console.log(`Found ${enrollments.length} due enrollments`);
        let processed = 0, failed = 0;
        for (const enrollment of enrollments) {
            try {
                const step = enrollment.step;
                if (!step) {
                    console.error(`No step found for enrollment ${enrollment.id}`);
                    continue;
                }
                if (step.channel === "email") {
                    if (!enrollment.access_token) {
                        console.error(`No access token for enrollment ${enrollment.id}`);
                        continue;
                    }
                    const tokenInfo = await (0, tokenRefresh_1.getValidAccessToken)({ accessToken: enrollment.access_token, refreshToken: enrollment.refresh_token ?? undefined, tokenExpiry: enrollment.token_expiry ?? undefined }, process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
                    const subject = (0, personalize_1.personalizeText)(step.template_subject, enrollment.contact);
                    const body = (0, personalize_1.personalizeText)(step.template_body, enrollment.contact);
                    const result = await (0, gmailSender_1.sendEmail)(tokenInfo.token, {
                        to: enrollment.contact.email,
                        subject,
                        body,
                        threadId: step.step_number > 1 ? (enrollment.gmail_thread_id ?? undefined) : undefined,
                    });
                    await completeStep(enrollment.id, step.step_number, {
                        success: result.success,
                        gmail_message_id: result.messageId ?? null,
                        gmail_thread_id: result.threadId ?? enrollment.gmail_thread_id ?? null,
                        subject,
                        body,
                        error: result.error ?? null,
                    });
                    if (result.success)
                        processed++;
                    else
                        failed++;
                }
                else {
                    console.log(`Channel ${step.channel} not yet implemented, skipping enrollment ${enrollment.id}`);
                }
            }
            catch (err) {
                failed++;
                console.error(`Error processing enrollment ${enrollment.id}:`, err.message);
            }
        }
        console.log(`Sequence processor done: ${processed} processed, ${failed} failed`);
        return { processed, failed, total: enrollments.length };
    },
});
async function fetchDueEnrollments() {
    try {
        const res = await fetch(`${BACKEND_URL}/api/internal/due-enrollments`, { headers: internalHeaders });
        if (!res.ok)
            return { enrollments: [] };
        return await res.json();
    }
    catch {
        return { enrollments: [] };
    }
}
async function completeStep(enrollmentId, stepNumber, data) {
    try {
        await fetch(`${BACKEND_URL}/api/internal/complete-enrollment-step`, {
            method: "POST",
            headers: internalHeaders,
            body: JSON.stringify({ enrollment_id: enrollmentId, step_number: stepNumber, ...data }),
        });
    }
    catch (err) {
        console.error("Failed to complete step:", err);
    }
}
