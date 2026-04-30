"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.providerRepository = void 0;
const db_1 = require("../db");
exports.providerRepository = {
    findGoogleProvider(userId) {
        return db_1.prisma.provider.findFirst({ where: { userId, name: "google" } });
    },
    listForUser(userId) {
        return db_1.prisma.provider.findMany({
            where: { userId },
            select: { name: true, createdAt: true },
        });
    },
    upsertGoogleProvider(userId, data) {
        return db_1.prisma.provider.upsert({
            where: { userId_name: { userId, name: "google" } },
            update: data,
            create: { userId, name: "google", ...data },
        });
    },
};
