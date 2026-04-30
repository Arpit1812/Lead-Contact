"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
exports.ensureUser = ensureUser;
const client_1 = require("@prisma/client");
exports.prisma = new client_1.PrismaClient();
const knownUsers = new Set();
async function ensureUser(userId) {
    if (knownUsers.has(userId))
        return;
    const exists = await exports.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!exists) {
        throw new Error("User not found");
    }
    knownUsers.add(userId);
}
