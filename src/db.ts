import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
const knownUsers = new Set<string>();

export async function ensureUser(userId: string): Promise<void> {
  if (knownUsers.has(userId)) return;
  const exists = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!exists) {
    throw new Error("User not found");
  }
  knownUsers.add(userId);
}
