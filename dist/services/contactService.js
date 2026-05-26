"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contactService = void 0;
const sync_1 = require("csv-parse/sync");
const contactRepository_1 = require("../repositories/contactRepository");
const http_1 = require("../utils/http");
const RESERVED_COLUMNS = new Set(["name", "email", "company", "title", "phone"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function readColumn(row, name) {
    return row[name] ?? row[name.toLowerCase()] ?? row[name.toUpperCase()] ?? "";
}
exports.contactService = {
    async upload(userId, rawSource, buffer) {
        if (buffer.byteLength > 5 * 1024 * 1024) {
            throw new http_1.HttpError(400, "CSV file is too large. Max size is 5MB.");
        }
        const source = rawSource.trim().slice(0, 200);
        const csvText = buffer.toString("utf-8").replace(/^﻿/, "");
        const records = (0, sync_1.parse)(csvText, {
            columns: (headers) => headers.map((header) => header.trim().toLowerCase()),
            skip_empty_lines: true,
            trim: true,
        });
        const existingEmails = await contactRepository_1.contactRepository.findEmailsByUser(userId);
        const seenEmails = new Set();
        const contacts = [];
        let duplicates = 0;
        let crossDuplicates = 0;
        let invalid = 0;
        for (const row of records) {
            const email = readColumn(row, "email").trim();
            if (!email || !EMAIL_RE.test(email)) {
                invalid += 1;
                continue;
            }
            const normalizedEmail = email.toLowerCase();
            if (seenEmails.has(normalizedEmail)) {
                duplicates += 1;
                continue;
            }
            seenEmails.add(normalizedEmail);
            if (existingEmails.has(normalizedEmail)) {
                crossDuplicates += 1;
                continue;
            }
            const customFields = Object.fromEntries(Object.entries(row).filter(([key]) => !RESERVED_COLUMNS.has(key.toLowerCase())));
            contacts.push({
                userId,
                source,
                name: readColumn(row, "name") || email,
                email,
                company: readColumn(row, "company") || null,
                title: readColumn(row, "title") || null,
                phone: readColumn(row, "phone") || null,
                customFields,
            });
        }
        if (contacts.length > 0) {
            await contactRepository_1.contactRepository.createMany(contacts);
        }
        return {
            message: "Contacts uploaded successfully",
            success: true,
            source,
            total_rows: records.length,
            imported: contacts.length,
            duplicates,
            cross_duplicates: crossDuplicates,
            invalid,
            uploaded: contacts.length,
        };
    },
    async list(userId, page, pageSize) {
        const [contacts, total] = await contactRepository_1.contactRepository.list(userId, page, pageSize);
        return { contacts, total, page, page_size: pageSize };
    },
    async listBySource(userId, source, page, pageSize) {
        const [contacts, total] = await contactRepository_1.contactRepository.listBySource(userId, source, page, pageSize);
        return { contacts, total, page, page_size: pageSize };
    },
    async delete(userId, contactId) {
        const contact = await contactRepository_1.contactRepository.findOwned(userId, contactId);
        if (!contact)
            throw new http_1.HttpError(404, "Contact not found");
        await contactRepository_1.contactRepository.delete(contactId);
        return { success: true };
    },
    async deleteBySource(userId, source) {
        const result = await contactRepository_1.contactRepository.deleteBySource(userId, source);
        return { deleted: result.count };
    },
    async stats(userId) {
        const [total, sources] = await Promise.all([contactRepository_1.contactRepository.count(userId), contactRepository_1.contactRepository.sourceStats(userId)]);
        return { total_contacts: total, sources };
    },
    async uploads(userId) {
        const grouped = await contactRepository_1.contactRepository.groupUploads(userId);
        return {
            uploads: grouped.map((row) => ({
                source: row.source,
                contact_count: row._count.source,
                first_uploaded: row._min.createdAt,
                last_uploaded: row._max.createdAt,
                total_uploads: row._count.source,
            })),
        };
    },
};
