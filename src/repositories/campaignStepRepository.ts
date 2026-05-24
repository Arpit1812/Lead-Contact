import { prisma } from "../db";

export const campaignStepRepository = {
  createMany(steps: { campaignId: string; stepNumber: number; delayDays: number; channel: string; templateId?: string | null }[]) {
    return prisma.campaignStep.createMany({ data: steps });
  },

  findByCampaign(campaignId: string) {
    return prisma.campaignStep.findMany({
      where: { campaignId },
      include: { template: { select: { id: true, name: true, subject: true, body: true } } },
      orderBy: { stepNumber: "asc" },
    });
  },

  findStep(campaignId: string, stepNumber: number) {
    return prisma.campaignStep.findUnique({
      where: { campaignId_stepNumber: { campaignId, stepNumber } },
      include: { template: true },
    });
  },

  countByCampaign(campaignId: string) {
    return prisma.campaignStep.count({ where: { campaignId } });
  },
};
