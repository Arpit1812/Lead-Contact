"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.campaignRepository = void 0;
const db_1 = require("../db");
exports.campaignRepository = {
    create(data) {
        return db_1.prisma.campaign.create({ data });
    },
    update(id, data) {
        return db_1.prisma.campaign.update({ where: { id }, data });
    },
    findOwned(userId, id) {
        return db_1.prisma.campaign.findFirst({ where: { id, userId } });
    },
    list(userId, page, pageSize, status) {
        const where = { userId, ...(status ? { status } : {}) };
        return Promise.all([
            db_1.prisma.campaign.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
            }),
            db_1.prisma.campaign.count({ where }),
        ]);
    },
    log(data) {
        return db_1.prisma.emailLog.create({ data });
    },
    listLogs(userId, page, pageSize, status, campaignId) {
        const where = {
            userId,
            ...(status ? { status } : {}),
            ...(campaignId ? { campaignId } : {}),
        };
        return Promise.all([
            db_1.prisma.emailLog.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
            }),
            db_1.prisma.emailLog.count({ where }),
        ]);
    },
};
