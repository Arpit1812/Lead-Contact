import { prisma } from "../db";

export const enrollmentRepository = {
  createMany(enrollments: { campaignId: string; contactId: string; nextStepAt: Date }[]) {
    return prisma.contactEnrollment.createMany({ data: enrollments, skipDuplicates: true });
  },

  findDue(limit = 100) {
    return prisma.contactEnrollment.findMany({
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

  advance(enrollmentId: string, nextStep: number | null, nextStepAt: Date | null, gmailThreadId?: string) {
    return prisma.contactEnrollment.update({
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

  exit(campaignId: string, contactEmail: string, reason: string) {
    return prisma.contactEnrollment.updateMany({
      where: { campaignId, contact: { email: contactEmail }, status: "active" },
      data: { status: "exited", exitedAt: new Date(), exitReason: reason, nextStepAt: null },
    });
  },

  statsByCampaign(campaignId: string) {
    return prisma.contactEnrollment.groupBy({
      by: ["status"],
      where: { campaignId },
      _count: { id: true },
    });
  },
};
