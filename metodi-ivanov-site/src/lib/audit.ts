import { prisma } from "./db";
import type { Prisma } from "@prisma/client";

export async function audit(
  userId: string | null,
  action: string,
  entityType?: string,
  entityId?: string,
  details?: Prisma.InputJsonValue,
) {
  try {
    await prisma.auditLog.create({ data: { userId, action, entityType, entityId, details } });
  } catch (e) {
    console.error("audit log failed", (e as Error).message);
  }
}
