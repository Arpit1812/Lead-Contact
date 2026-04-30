import { prisma } from "../db";

export const calendarRepository = {
  find(userId: string) {
    return prisma.calendarConnection.findUnique({ where: { userId } });
  },

  upsert(
    userId: string,
    data: {
      apiKey: string;
      username?: string | null;
      eventTypeId?: number | null;
      eventTypeSlug?: string | null;
      eventTypeName?: string | null;
      calToolsEnabled?: boolean;
    },
  ) {
    return prisma.calendarConnection.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data },
    });
  },

  update(userId: string, data: { eventTypeId?: number | null; eventTypeSlug?: string | null; eventTypeName?: string | null; calToolsEnabled?: boolean }) {
    return prisma.calendarConnection.update({ where: { userId }, data });
  },

  delete(userId: string) {
    return prisma.calendarConnection.deleteMany({ where: { userId } });
  },
};
