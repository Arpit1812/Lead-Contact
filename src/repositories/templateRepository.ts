import { prisma } from "../db";

export const templateRepository = {
  create(data: { userId: string; name: string; subject: string; body: string; variables: string[] }) {
    return prisma.template.create({ data });
  },

  list(userId: string, page: number, pageSize: number) {
    return Promise.all([
      prisma.template.findMany({
        where: { userId, isActive: true },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      prisma.template.count({ where: { userId, isActive: true } }),
    ]);
  },

  findOwned(userId: string, id: string) {
    return prisma.template.findFirst({ where: { id, userId, isActive: true } });
  },

  update(id: string, data: { name?: string; subject?: string; body?: string; variables?: string[] }) {
    return prisma.template.update({ where: { id }, data });
  },

  softDelete(id: string) {
    return prisma.template.update({ where: { id }, data: { isActive: false } });
  },
};
