"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.campaignStepRepository = void 0;
const db_1 = require("../db");
exports.campaignStepRepository = {
    createMany(steps) {
        return db_1.prisma.campaignStep.createMany({ data: steps });
    },
    findByCampaign(campaignId) {
        return db_1.prisma.campaignStep.findMany({
            where: { campaignId },
            include: { template: { select: { id: true, name: true, subject: true, body: true } } },
            orderBy: { stepNumber: "asc" },
        });
    },
    findStep(campaignId, stepNumber) {
        return db_1.prisma.campaignStep.findUnique({
            where: { campaignId_stepNumber: { campaignId, stepNumber } },
            include: { template: true },
        });
    },
    countByCampaign(campaignId) {
        return db_1.prisma.campaignStep.count({ where: { campaignId } });
    },
};
