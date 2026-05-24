import { prisma } from "../db";

export const providerRepository = {
  findGoogleProvider(userId: string) {
    return prisma.provider.findFirst({ where: { userId, name: "google" }, orderBy: { createdAt: "asc" } });
  },

  findGoogleProviderById(userId: string, providerId: string) {
    return prisma.provider.findFirst({ where: { id: providerId, userId, name: "google" } });
  },

  listGoogleProviders(userId: string) {
    return prisma.provider.findMany({
      where: { userId, name: "google" },
      select: { id: true, name: true, email: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });
  },

  listForUser(userId: string) {
    return prisma.provider.findMany({
      where: { userId },
      select: { id: true, name: true, email: true, createdAt: true },
    });
  },

  upsertGoogleProvider(
    userId: string,
    data: { accessToken?: string | null; refreshToken?: string | null; expiresAt?: Date | null; scope?: string | null; email?: string },
  ) {
    const email = data.email ?? "";
    // Only include fields that are explicitly provided (not undefined)
    // refreshToken: skip null so we never overwrite a stored token with null
    // (Google only returns refresh_token on first authorization)
    const updateData = Object.fromEntries(
      Object.entries({ accessToken: data.accessToken, expiresAt: data.expiresAt, scope: data.scope })
        .filter(([, v]) => v !== undefined),
    );
    if (data.refreshToken != null) {
      (updateData as any).refreshToken = data.refreshToken;
    }
    return prisma.provider.upsert({
      where: { userId_name_email: { userId, name: "google", email } },
      update: updateData,
      create: { userId, name: "google", email, accessToken: data.accessToken ?? "", refreshToken: data.refreshToken ?? null, expiresAt: data.expiresAt ?? null, scope: data.scope ?? null },
    });
  },

  updateProviderById(
    providerId: string,
    data: { accessToken?: string; expiresAt?: Date | null; refreshToken?: string | null },
  ) {
    return prisma.provider.update({ where: { id: providerId }, data });
  },

  deleteProvider(userId: string, providerId: string) {
    return prisma.provider.deleteMany({ where: { id: providerId, userId } });
  },
};
