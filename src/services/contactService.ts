import { parse } from "csv-parse/sync";
import { contactRepository } from "../repositories/contactRepository";
import { HttpError } from "../utils/http";

const RESERVED_COLUMNS = new Set(["name", "email", "company", "title", "phone"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readColumn(row: Record<string, string>, name: string): string {
  return row[name] ?? row[name.toLowerCase()] ?? row[name.toUpperCase()] ?? "";
}

export const contactService = {
  async upload(userId: string, rawSource: string, buffer: Buffer) {
    if (buffer.byteLength > 5 * 1024 * 1024) {
      throw new HttpError(400, "CSV file is too large. Max size is 5MB.");
    }

    const source = rawSource.trim().slice(0, 200);

    const csvText = buffer.toString("utf-8").replace(/^﻿/, "");
    const records = parse(csvText, {
      columns: (headers: string[]) => headers.map((header) => header.trim().toLowerCase()),
      skip_empty_lines: true,
      trim: true,
    }) as Record<string, string>[];

    const existingEmails = await contactRepository.findEmailsByUser(userId);
    const seenEmails = new Set<string>();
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

      const customFields = Object.fromEntries(
        Object.entries(row).filter(([key]) => !RESERVED_COLUMNS.has(key.toLowerCase())),
      );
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
      await contactRepository.createMany(contacts);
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

  async list(userId: string, page: number, pageSize: number) {
    const [contacts, total] = await contactRepository.list(userId, page, pageSize);
    return { contacts, total, page, page_size: pageSize };
  },

  async listBySource(userId: string, source: string, page: number, pageSize: number) {
    const [contacts, total] = await contactRepository.listBySource(userId, source, page, pageSize);
    return { contacts, total, page, page_size: pageSize };
  },

  async delete(userId: string, contactId: string) {
    const contact = await contactRepository.findOwned(userId, contactId);
    if (!contact) throw new HttpError(404, "Contact not found");
    await contactRepository.delete(contactId);
    return { success: true };
  },

  async deleteBySource(userId: string, source: string) {
    const result = await contactRepository.deleteBySource(userId, source);
    return { deleted: result.count };
  },

  async stats(userId: string) {
    const [total, sources] = await Promise.all([contactRepository.count(userId), contactRepository.sourceStats(userId)]);
    return { total_contacts: total, sources };
  },

  async uploads(userId: string) {
    const grouped = await contactRepository.groupUploads(userId);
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
