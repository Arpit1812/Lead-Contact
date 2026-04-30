"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.templateRepository = void 0;
const db_1 = require("../db");
exports.templateRepository = {
    create(data) {
        return db_1.prisma.template.create({ data });
    },
    list(userId, page, pageSize) {
        return Promise.all([
            db_1.prisma.template.findMany({
                where: { userId, isActive: true },
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
            }),
            db_1.prisma.template.count({ where: { userId, isActive: true } }),
        ]);
    },
    findOwned(userId, id) {
        return db_1.prisma.template.findFirst({ where: { id, userId, isActive: true } });
    },
    update(id, data) {
        return db_1.prisma.template.update({ where: { id }, data });
    },
    softDelete(id) {
        return db_1.prisma.template.update({ where: { id }, data: { isActive: false } });
    },
};
