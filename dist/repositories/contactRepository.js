"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contactRepository = void 0;
const db_1 = require("../db");
exports.contactRepository = {
    createMany(contacts) {
        return db_1.prisma.contact.createMany({ data: contacts });
    },
    list(userId, page, pageSize) {
        return Promise.all([
            db_1.prisma.contact.findMany({
                where: { userId },
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
            }),
            db_1.prisma.contact.count({ where: { userId } }),
        ]);
    },
    listBySource(userId, source, page, pageSize) {
        return Promise.all([
            db_1.prisma.contact.findMany({
                where: { userId, source },
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
            }),
            db_1.prisma.contact.count({ where: { userId, source } }),
        ]);
    },
    findBySource(userId, source) {
        return db_1.prisma.contact.findMany({ where: { userId, source }, orderBy: { createdAt: "asc" } });
    },
    findFirstBySource(userId, source) {
        return db_1.prisma.contact.findFirst({ where: { userId, source }, orderBy: { createdAt: "asc" } });
    },
    count(userId) {
        return db_1.prisma.contact.count({ where: { userId } });
    },
    groupUploads(userId) {
        return db_1.prisma.contact.groupBy({
            by: ["source"],
            where: { userId },
            _count: { source: true },
            _min: { createdAt: true },
            _max: { createdAt: true },
        });
    },
    async sourceStats(userId) {
        const grouped = await db_1.prisma.contact.groupBy({
            by: ["source"],
            where: { userId },
            _count: { source: true },
        });
        return Object.fromEntries(grouped.map((row) => [row.source, row._count.source]));
    },
    findOwned(userId, id) {
        return db_1.prisma.contact.findFirst({ where: { id, userId } });
    },
    delete(id) {
        return db_1.prisma.contact.delete({ where: { id } });
    },
    deleteBySource(userId, source) {
        return db_1.prisma.contact.deleteMany({ where: { userId, source } });
    },
    async findEmailsByUser(userId) {
        const contacts = await db_1.prisma.contact.findMany({ where: { userId }, select: { email: true } });
        return new Set(contacts.map((c) => c.email.toLowerCase()));
    },
};
