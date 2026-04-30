import { prisma } from "../db";

export const promptRepository = {
  findDefault(userId: string) {
    return prisma.prompt.findFirst({ where: { userId, isDefault: true, isActive: true } });
  },

  async create(data: {
    userId: string;
    name: string;
    description?: string | null;
    content: string;
    isDefault?: boolean;
  }) {
    if (data.isDefault) {
      await prisma.prompt.updateMany({ where: { userId: data.userId }, data: { isDefault: false } });
    }
    return prisma.prompt.create({ data: { ...data, isDefault: Boolean(data.isDefault) } });
  },

  list(userId: string, page: number, pageSize: number) {
    return Promise.all([
      prisma.prompt.findMany({
        where: { userId, isActive: true },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      prisma.prompt.count({ where: { userId, isActive: true } }),
    ]);
  },

  findOwned(userId: string, id: string) {
    return prisma.prompt.findFirst({ where: { id, userId, isActive: true } });
  },

  async update(
    userId: string,
    id: string,
    data: { name?: string; description?: string | null; content?: string; isDefault?: boolean },
  ) {
    if (data.isDefault) {
      await prisma.prompt.updateMany({ where: { userId }, data: { isDefault: false } });
    }
    return prisma.prompt.update({ where: { id }, data });
  },

  async setDefault(userId: string, id: string) {
    await prisma.prompt.updateMany({ where: { userId }, data: { isDefault: false } });
    return prisma.prompt.update({ where: { id }, data: { isDefault: true } });
  },

  softDelete(id: string) {
    return prisma.prompt.update({ where: { id }, data: { isActive: false } });
  },
};
