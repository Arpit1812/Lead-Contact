"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.providerRepository = void 0;
const db_1 = require("../db");
exports.providerRepository = {
    findGoogleProvider(userId) {
        return db_1.prisma.provider.findFirst({ where: { userId, name: "google" }, orderBy: { createdAt: "asc" } });
    },
    findGoogleProviderById(userId, providerId) {
        return db_1.prisma.provider.findFirst({ where: { id: providerId, userId, name: "google" } });
    },
    listGoogleProviders(userId) {
        return db_1.prisma.provider.findMany({
            where: { userId, name: "google" },
            select: { id: true, name: true, email: true, createdAt: true },
            orderBy: { createdAt: "asc" },
        });
    },
    listForUser(userId) {
        return db_1.prisma.provider.findMany({
            where: { userId },
            select: { id: true, name: true, email: true, createdAt: true },
        });
    },
    upsertGoogleProvider(userId, data) {
        const email = data.email ?? "";
        // Only include fields that are explicitly provided (not undefined)
        // refreshToken: skip null so we never overwrite a stored token with null
        // (Google only returns refresh_token on first authorization)
        const updateData = Object.fromEntries(Object.entries({ accessToken: data.accessToken, expiresAt: data.expiresAt, scope: data.scope })
            .filter(([, v]) => v !== undefined));
        if (data.refreshToken != null) {
            updateData.refreshToken = data.refreshToken;
        }
        return db_1.prisma.provider.upsert({
            where: { userId_name_email: { userId, name: "google", email } },
            update: updateData,
            create: { userId, name: "google", email, accessToken: data.accessToken ?? "", refreshToken: data.refreshToken ?? null, expiresAt: data.expiresAt ?? null, scope: data.scope ?? null },
        });
    },
    updateProviderById(providerId, data) {
        return db_1.prisma.provider.update({ where: { id: providerId }, data });
    },
    deleteProvider(userId, providerId) {
        return db_1.prisma.provider.deleteMany({ where: { id: providerId, userId } });
    },
};
