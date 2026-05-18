import { prisma } from "../db";

export const providerRepository = {
  findGoogleProvider(userId: string) {
    return prisma.provider.findFirst({ where: { userId, name: "google" } });
  },

  listForUser(userId: string) {
    return prisma.provider.findMany({
      where: { userId },
      select: { name: true, createdAt: true },
    });
  },

  upsertGoogleProvider(
    userId: string,
    data: { accessToken?: string | null; refreshToken?: string | null; expiresAt?: Date | null; scope?: string | null },
  ) {
    const updateData = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    return prisma.provider.upsert({
      where: { userId_name: { userId, name: "google" } },
      update: updateData,
      create: { userId, name: "google", accessToken: data.accessToken ?? "", ...data },
    });
  },
};
