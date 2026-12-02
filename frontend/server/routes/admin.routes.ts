import { Router } from 'express';
import { RoleName, UserStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { logAudit } from '../services/audit.service';
import { AppError, sendSuccess } from '../utils/apiResponse';
import { sanitizeText } from '../utils/sanitize';
import { adminUserUpdateSchema, updateSettingsSchema } from '../validators/schemas';

export const adminRouter = Router();

adminRouter.use(authenticate, requireRole(RoleName.SUPER_ADMIN));

adminRouter.get('/users', async (req, res, next) => {
  try {
    const search = req.query.search as string | undefined;
    const status = req.query.status as UserStatus | undefined;
    const where: any = { deletedAt: null };
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        emailVerified: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        userRoles: { include: { role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, users);
  } catch (err) {
    return next(err);
  }
});

adminRouter.patch('/users/:id', validateBody(adminUserUpdateSchema), async (req, res, next) => {
  try {
    const { role, ...fields } = req.body;
    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: req.params.id },
        data: {
          ...(fields.fullName ? { fullName: sanitizeText(fields.fullName) } : {}),
          ...(fields.phone !== undefined ? { phone: fields.phone } : {}),
          ...(fields.status ? { status: fields.status } : {}),
          ...(fields.emailVerified !== undefined ? { emailVerified: fields.emailVerified } : {}),
        },
      });

      if (role) {
        const roleObj = await tx.role.findUnique({ where: { name: role } });
        if (!roleObj) throw new AppError('Invalid role', 400, 'INVALID_ROLE');
        await tx.userRole.deleteMany({ where: { userId: user.id } });
        await tx.userRole.create({ data: { userId: user.id, roleId: roleObj.id } });
      }
      return user;
    });

    await logAudit({
      userId: req.user!.id,
      action: 'ADMIN_USER_UPDATED',
      entityType: 'User',
      entityId: req.params.id,
    });

    return sendSuccess(res, updated, 'User updated');
  } catch (err) {
    return next(err);
  }
});

adminRouter.post('/users/bulk-status', async (req, res, next) => {
  try {
    const { userIds, status } = req.body as { userIds: string[]; status: UserStatus };
    if (!Array.isArray(userIds) || userIds.length === 0) {
      throw new AppError('userIds array is required', 400, 'VALIDATION_ERROR');
    }
    await prisma.user.updateMany({
      where: { id: { in: userIds } },
      data: { status },
    });
    await logAudit({
      userId: req.user!.id,
      action: 'ADMIN_BULK_USER_STATUS',
      entityType: 'User',
      details: `${userIds.length} users set to ${status}`,
    });
    return sendSuccess(res, null, 'Bulk user status updated');
  } catch (err) {
    return next(err);
  }
});

adminRouter.delete('/users/:id', async (req, res, next) => {
  try {
    if (req.params.id === req.user!.id) {
      throw new AppError('Cannot deactivate your own Super Admin account', 400, 'SELF_DELETE_FORBIDDEN');
    }
    await prisma.user.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), status: UserStatus.DEACTIVATED },
    });
    return sendSuccess(res, null, 'User deactivated');
  } catch (err) {
    return next(err);
  }
});

adminRouter.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await prisma.auditLog.findMany({
      include: { user: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return sendSuccess(res, logs);
  } catch (err) {
    return next(err);
  }
});

adminRouter.get('/login-logs', async (_req, res, next) => {
  try {
    const logs = await prisma.loginLog.findMany({
      include: { user: { select: { fullName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return sendSuccess(res, logs);
  } catch (err) {
    return next(err);
  }
});

adminRouter.get('/verifications', async (_req, res, next) => {
  try {
    const items = await prisma.hospitalVerification.findMany({
      include: {
        hospital: { select: { id: true, name: true } },
        donorProfile: { select: { id: true, donorCode: true, fullName: true, verificationStatus: true } },
        recipientProfile: { select: { id: true, caseReferenceNumber: true, fullName: true, verificationStatus: true } },
        reviewer: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
});

export const settingsRouter = Router();

settingsRouter.get('/', async (_req, res, next) => {
  try {
    const settings = await prisma.systemSetting.findMany({ orderBy: { group: 'asc' } });
    return sendSuccess(res, settings);
  } catch (err) {
    return next(err);
  }
});

settingsRouter.patch(
  '/',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN),
  validateBody(updateSettingsSchema),
  async (req, res, next) => {
    try {
      const results = await prisma.$transaction(
        req.body.settings.map((s: any) =>
          prisma.systemSetting.upsert({
            where: { key: s.key },
            update: {
              value: s.value,
              ...(s.group ? { group: s.group } : {}),
              ...(s.description !== undefined ? { description: s.description } : {}),
              ...(s.isPublic !== undefined ? { isPublic: s.isPublic } : {}),
            },
            create: {
              key: s.key,
              value: s.value,
              group: s.group || 'GENERAL',
              description: s.description,
              isPublic: s.isPublic ?? false,
            },
          })
        )
      );
      return sendSuccess(res, results, 'System settings updated');
    } catch (err) {
      return next(err);
    }
  }
);
