import { Prisma } from "@prisma/client";
import { prisma } from "../db";

export type ContactCreateInput = {
  userId: string;
  source: string;
  name: string;
  email: string;
  company?: string | null;
  title?: string | null;
  phone?: string | null;
  customFields?: Prisma.InputJsonValue;
};

export const contactRepository = {
  createMany(contacts: ContactCreateInput[]) {
    return prisma.contact.createMany({ data: contacts });
  },

  list(userId: string, page: number, pageSize: number) {
    return Promise.all([
      prisma.contact.findMany({
        where: { userId },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      prisma.contact.count({ where: { userId } }),
    ]);
  },

  listBySource(userId: string, source: string, page: number, pageSize: number) {
    return Promise.all([
      prisma.contact.findMany({
        where: { userId, source },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      prisma.contact.count({ where: { userId, source } }),
    ]);
  },

  findBySource(userId: string, source: string) {
    return prisma.contact.findMany({ where: { userId, source }, orderBy: { createdAt: "asc" } });
  },

  findFirstBySource(userId: string, source: string) {
    return prisma.contact.findFirst({ where: { userId, source }, orderBy: { createdAt: "asc" } });
  },

  count(userId: string) {
    return prisma.contact.count({ where: { userId } });
  },

  groupUploads(userId: string) {
    return prisma.contact.groupBy({
      by: ["source"],
      where: { userId },
      _count: { source: true },
      _min: { createdAt: true },
      _max: { createdAt: true },
    });
  },

  async sourceStats(userId: string) {
    const grouped = await prisma.contact.groupBy({
      by: ["source"],
      where: { userId },
      _count: { source: true },
    });
    return Object.fromEntries(grouped.map((row) => [row.source, row._count.source]));
  },

  findOwned(userId: string, id: string) {
    return prisma.contact.findFirst({ where: { id, userId } });
  },

  delete(id: string) {
    return prisma.contact.delete({ where: { id } });
  },

  deleteBySource(userId: string, source: string) {
    return prisma.contact.deleteMany({ where: { userId, source } });
  },

  async findEmailsByUser(userId: string): Promise<Set<string>> {
    const contacts = await prisma.contact.findMany({ where: { userId }, select: { email: true } });
    return new Set(contacts.map((c) => c.email.toLowerCase()));
  },
};
