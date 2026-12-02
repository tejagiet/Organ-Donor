import { prisma } from '../config/prisma';

export async function logAudit(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string;
  ipAddress?: string;
  status?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        details: params.details,
        ipAddress: params.ipAddress,
        status: params.status || 'SUCCESS',
      },
    });
  } catch (err) {
    console.error('Audit log write failed:', (err as Error).message);
  }
}

export async function logLoginAttempt(params: {
  userId?: string | null;
  email: string;
  ipAddress?: string;
  userAgent?: string;
  success: boolean;
  reason?: string;
}) {
  try {
    await prisma.loginLog.create({
      data: {
        userId: params.userId ?? null,
        email: params.email,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
        success: params.success,
        reason: params.reason,
      },
    });
  } catch (err) {
    console.error('Login log write failed:', (err as Error).message);
  }
}
