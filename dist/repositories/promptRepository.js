"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.promptRepository = void 0;
const db_1 = require("../db");
exports.promptRepository = {
    findDefault(userId) {
        return db_1.prisma.prompt.findFirst({ where: { userId, isDefault: true, isActive: true } });
    },
    async create(data) {
        if (data.isDefault) {
            await db_1.prisma.prompt.updateMany({ where: { userId: data.userId }, data: { isDefault: false } });
        }
        return db_1.prisma.prompt.create({ data: { ...data, isDefault: Boolean(data.isDefault) } });
    },
    list(userId, page, pageSize) {
        return Promise.all([
            db_1.prisma.prompt.findMany({
                where: { userId, isActive: true },
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
            }),
            db_1.prisma.prompt.count({ where: { userId, isActive: true } }),
        ]);
    },
    findOwned(userId, id) {
        return db_1.prisma.prompt.findFirst({ where: { id, userId, isActive: true } });
    },
    async update(userId, id, data) {
        if (data.isDefault) {
            await db_1.prisma.prompt.updateMany({ where: { userId }, data: { isDefault: false } });
        }
        return db_1.prisma.prompt.update({ where: { id }, data });
    },
    async setDefault(userId, id) {
        await db_1.prisma.prompt.updateMany({ where: { userId }, data: { isDefault: false } });
        return db_1.prisma.prompt.update({ where: { id }, data: { isDefault: true } });
    },
    softDelete(id) {
        return db_1.prisma.prompt.update({ where: { id }, data: { isActive: false } });
    },
};
