"use strict";
/**
 * Lightweight Gmail sender using raw fetch API
 * No heavy googleapis dependency!
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = sendEmail;
exports.clearGmailCache = clearGmailCache;
exports.sendEmailBatch = sendEmailBatch;
exports.getInboxMessages = getInboxMessages;
exports.getMessage = getMessage;
exports.getThread = getThread;
exports.extractEmailBody = extractEmailBody;
exports.getHeader = getHeader;
/**
 * Send an email using Gmail REST API directly (no googleapis library)
 */
async function sendEmail(accessToken, emailData) {
    try {
        // Create RFC 2822 email message
        const rawMessage = createRawEmail(emailData);
        // Build request body
        const requestBody = {
            raw: rawMessage,
        };
        // If replying to a thread, include threadId
        if (emailData.threadId) {
            requestBody.threadId = emailData.threadId;
        }
        // Send via Gmail REST API
        const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData?.error?.message || response.statusText;
            throw new Error(errorMessage);
        }
        const data = await response.json();
        return {
            success: true,
            messageId: data.id,
            threadId: data.threadId,
        };
    }
    catch (error) {
        console.error(`Error sending to ${emailData.to}:`, error.message);
        return {
            success: false,
            error: error.message || 'Unknown error',
        };
    }
}
/**
 * Convert plain text line breaks to HTML for proper email rendering
 */
function convertLineBreaksToHtml(text) {
    // If the text already contains HTML tags, assume it's already formatted
    if (/<[a-z][\s\S]*>/i.test(text)) {
        return text;
    }
    // Escape HTML entities first to prevent XSS
    let escaped = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    // Convert line breaks to <br> tags
    // Handle both \r\n (Windows) and \n (Unix) line endings
    escaped = escaped
        .replace(/\r\n/g, '<br>')
        .replace(/\n/g, '<br>')
        .replace(/\r/g, '<br>');
    return escaped;
}
/**
 * Create base64url encoded RFC 2822 email message
 */
function createRawEmail(emailData) {
    const { to, subject, body, from, inReplyTo, references } = emailData;
    // Build email headers (RFC 2822 format)
    const headerParts = [
        `To: ${to}`,
    ];
    if (from) {
        headerParts.push(`From: ${from}`);
    }
    // Add threading headers for replies
    if (inReplyTo) {
        headerParts.push(`In-Reply-To: ${inReplyTo}`);
    }
    if (references) {
        headerParts.push(`References: ${references}`);
    }
    headerParts.push(`Subject: =?UTF-8?B?${Buffer.from(subject).toString('base64')}?=`, 'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8');
    // Convert line breaks to HTML before sending
    const htmlBody = convertLineBreaksToHtml(body);
    // Join headers, add blank line, then body
    const message = headerParts.join('\r\n') + '\r\n\r\n' + htmlBody;
    // Convert to base64url format
    const base64 = Buffer.from(message).toString('base64');
    return base64
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}
/**
 * Clear Gmail cache - no longer needed but kept for compatibility
 */
function clearGmailCache() {
    // No-op - we don't cache anything now
}
/**
 * Send emails in a batch
 */
async function sendEmailBatch(accessToken, emails, _batchSize = 10, delayMs = 500) {
    let sent = 0;
    let failed = 0;
    const errors = [];
    for (const email of emails) {
        const result = await sendEmail(accessToken, email);
        if (result.success) {
            sent++;
        }
        else {
            failed++;
            errors.push(`${email.to}: ${result.error}`);
        }
        // Delay between emails
        if (delayMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
    }
    return { sent, failed, errors };
}
/**
 * Get messages from Gmail inbox
 */
async function getInboxMessages(accessToken, query = '', maxResults = 10) {
    try {
        const params = new URLSearchParams({
            maxResults: maxResults.toString(),
        });
        if (query) {
            params.append('q', query);
        }
        const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?${params}`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
            },
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch messages: ${response.statusText}`);
        }
        const data = await response.json();
        return { messages: data.messages || [] };
    }
    catch (error) {
        return { messages: [], error: error.message };
    }
}
/**
 * Get a specific message by ID
 */
async function getMessage(accessToken, messageId) {
    try {
        const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}?format=full`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
            },
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch message: ${response.statusText}`);
        }
        const data = await response.json();
        return { message: data };
    }
    catch (error) {
        return { error: error.message };
    }
}
/**
 * Get messages in a specific thread
 */
async function getThread(accessToken, threadId) {
    try {
        const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/threads/${threadId}?format=full`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
            },
        });
        if (!response.ok) {
            throw new Error(`Failed to fetch thread: ${response.statusText}`);
        }
        const data = await response.json();
        return { thread: data };
    }
    catch (error) {
        return { error: error.message };
    }
}
/**
 * Extract email body from Gmail message
 */
function extractEmailBody(message) {
    const payload = message.payload;
    // Try to get body from parts
    if (payload.parts) {
        for (const part of payload.parts) {
            if (part.mimeType === 'text/plain' && part.body?.data) {
                return Buffer.from(part.body.data, 'base64').toString('utf-8');
            }
            if (part.mimeType === 'text/html' && part.body?.data) {
                return Buffer.from(part.body.data, 'base64').toString('utf-8');
            }
        }
    }
    // Try direct body
    if (payload.body?.data) {
        return Buffer.from(payload.body.data, 'base64').toString('utf-8');
    }
    return '';
}
/**
 * Extract header value from Gmail message
 */
function getHeader(message, headerName) {
    const headers = message.payload?.headers || [];
    const header = headers.find((h) => h.name.toLowerCase() === headerName.toLowerCase());
    return header?.value;
}
