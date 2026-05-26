"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enrollmentRepository = void 0;
const db_1 = require("../db");
exports.enrollmentRepository = {
    createMany(enrollments) {
        return db_1.prisma.contactEnrollment.createMany({ data: enrollments, skipDuplicates: true });
    },
    findDue(limit = 100) {
        return db_1.prisma.contactEnrollment.findMany({
            where: { status: "active", nextStepAt: { lte: new Date() } },
            include: {
                contact: true,
                campaign: {
                    include: {
                        provider: { select: { id: true, accessToken: true, refreshToken: true, expiresAt: true } },
                    },
                },
            },
            orderBy: { nextStepAt: "asc" },
            take: limit,
        });
    },
    advance(enrollmentId, nextStep, nextStepAt, gmailThreadId) {
        return db_1.prisma.contactEnrollment.update({
            where: { id: enrollmentId },
            data: {
                currentStep: nextStep ?? undefined,
                nextStepAt,
                status: nextStep === null ? "completed" : "active",
                ...(gmailThreadId ? { gmailThreadId } : {}),
                updatedAt: new Date(),
            },
        });
    },
    exit(campaignId, contactEmail, reason) {
        return db_1.prisma.contactEnrollment.updateMany({
            where: { campaignId, contact: { email: contactEmail }, status: "active" },
            data: { status: "exited", exitedAt: new Date(), exitReason: reason, nextStepAt: null },
        });
    },
    statsByCampaign(campaignId) {
        return db_1.prisma.contactEnrollment.groupBy({
            by: ["status"],
            where: { campaignId },
            _count: { id: true },
        });
    },
};
