import { Prisma } from "@prisma/client";
import { prisma } from "../db";

export const campaignRepository = {
  create(data: Prisma.CampaignUncheckedCreateInput) {
    return prisma.campaign.create({ data });
  },

  update(id: string, data: Prisma.CampaignUncheckedUpdateInput) {
    return prisma.campaign.update({ where: { id }, data });
  },

  findOwned(userId: string, id: string) {
    return prisma.campaign.findFirst({ where: { id, userId } });
  },

  list(userId: string, page: number, pageSize: number, status?: string) {
    const where: Prisma.CampaignWhereInput = { userId, ...(status ? { status } : {}) };
    return Promise.all([
      prisma.campaign.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      prisma.campaign.count({ where }),
    ]);
  },

  log(data: Prisma.EmailLogUncheckedCreateInput) {
    return prisma.emailLog.create({ data });
  },

  listLogs(userId: string, page: number, pageSize: number, status?: string, campaignId?: string) {
    const where: Prisma.EmailLogWhereInput = {
      userId,
      ...(status ? { status } : {}),
      ...(campaignId ? { campaignId } : {}),
    };
    return Promise.all([
      prisma.emailLog.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      prisma.emailLog.count({ where }),
    ]);
  },
};
