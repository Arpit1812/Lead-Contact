"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calendarRepository = void 0;
const db_1 = require("../db");
exports.calendarRepository = {
    find(userId) {
        return db_1.prisma.calendarConnection.findUnique({ where: { userId } });
    },
    upsert(userId, data) {
        return db_1.prisma.calendarConnection.upsert({
            where: { userId },
            update: data,
            create: { userId, ...data },
        });
    },
    update(userId, data) {
        return db_1.prisma.calendarConnection.update({ where: { userId }, data });
    },
    delete(userId) {
        return db_1.prisma.calendarConnection.deleteMany({ where: { userId } });
    },
};
