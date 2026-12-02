import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, optionalAuthenticate, requireRole } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { exportReport, getAnalyticsOverview, getPublicStats } from '../services/analytics.service';
import {
  createNotification,
  getUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notification.service';
import { AppError, sendSuccess } from '../utils/apiResponse';
import { generateReferenceCode, sanitizeText } from '../utils/sanitize';
import { createNotificationSchema, supportMessageSchema, supportTicketSchema } from '../validators/schemas';

export const notificationRouter = Router();

notificationRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const data = await getUserNotifications(req.user!.id, req.user!.roles);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

notificationRouter.post(
  '/',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN, RoleName.TRANSPLANT_COORDINATOR),
  validateBody(createNotificationSchema),
  async (req, res, next) => {
    try {
      const created = await createNotification(req.body);
      return sendSuccess(res, created, 'Notification dispatched', 201);
    } catch (err) {
      return next(err);
    }
  }
);

notificationRouter.patch('/:id/read', authenticate, async (req, res, next) => {
  try {
    const updated = await markNotificationRead(req.params.id, req.user!.id, req.user!.roles);
    if (!updated) throw new AppError('Notification not found', 404, 'NOT_FOUND');
    return sendSuccess(res, updated, 'Marked as read');
  } catch (err) {
    return next(err);
  }
});

notificationRouter.post('/read-all', authenticate, async (req, res, next) => {
  try {
    await markAllNotificationsRead(req.user!.id, req.user!.roles);
    return sendSuccess(res, null, 'All notifications marked as read');
  } catch (err) {
    return next(err);
  }
});

export const supportRouter = Router();

supportRouter.get('/tickets', authenticate, async (req, res, next) => {
  try {
    const where: any = { deletedAt: null };
    if (!req.user!.roles.includes(RoleName.SUPER_ADMIN)) {
      where.userId = req.user!.id;
    }
    const tickets = await prisma.supportTicket.findMany({
      where,
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, tickets);
  } catch (err) {
    return next(err);
  }
});

supportRouter.post('/tickets', optionalAuthenticate, validateBody(supportTicketSchema), async (req, res, next) => {
  try {
    const ticket = await prisma.$transaction(async (tx) => {
      const created = await tx.supportTicket.create({
        data: {
          ticketNumber: generateReferenceCode('TKT'),
          userId: req.user?.id ?? null,
          contactName: req.body.contactName ? sanitizeText(req.body.contactName) : req.user?.fullName,
          contactEmail: req.body.contactEmail || req.user?.email,
          subject: sanitizeText(req.body.subject),
          category: sanitizeText(req.body.category),
          priority: req.body.priority,
          status: 'OPEN',
        },
      });

      await tx.supportMessage.create({
        data: {
          ticketId: created.id,
          senderId: req.user?.id ?? null,
          senderName: req.user?.fullName || req.body.contactName || 'Public Visitor',
          message: sanitizeText(req.body.message),
        },
      });

      return created;
    });
    return sendSuccess(res, ticket, 'Support query submitted', 201);
  } catch (err) {
    return next(err);
  }
});

supportRouter.post('/tickets/:id/messages', authenticate, validateBody(supportMessageSchema), async (req, res, next) => {
  try {
    const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
    if (!ticket) throw new AppError('Ticket not found', 404, 'NOT_FOUND');
    if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && ticket.userId !== req.user!.id) {
      throw new AppError('Forbidden', 403, 'FORBIDDEN');
    }

    const msg = await prisma.supportMessage.create({
      data: {
        ticketId: ticket.id,
        senderId: req.user!.id,
        senderName: req.user!.fullName,
        message: sanitizeText(req.body.message),
      },
    });
    return sendSuccess(res, msg, 'Reply added', 201);
  } catch (err) {
    return next(err);
  }
});

supportRouter.patch(
  '/tickets/:id/status',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const updated = await prisma.supportTicket.update({
        where: { id: req.params.id },
        data: { status: req.body.status },
      });
      return sendSuccess(res, updated, 'Ticket status updated');
    } catch (err) {
      return next(err);
    }
  }
);

export const analyticsRouter = Router();

analyticsRouter.get('/public', async (_req, res, next) => {
  try {
    const stats = await getPublicStats();
    return sendSuccess(res, stats);
  } catch (err) {
    return next(err);
  }
});

analyticsRouter.get(
  '/overview',
  authenticate,
  requireRole(
    RoleName.SUPER_ADMIN,
    RoleName.HOSPITAL_ADMIN,
    RoleName.TRANSPLANT_COORDINATOR,
    RoleName.DOCTOR
  ),
  async (req, res, next) => {
    try {
      const filter = { ...(req.query as Record<string, string>) };
      if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && req.user!.hospitalId) {
        filter.hospitalId = req.user!.hospitalId;
      }
      const data = await getAnalyticsOverview(filter);
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  }
);

export const reportRouter = Router();

reportRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const where: any = {};
    if (!req.user!.roles.includes(RoleName.SUPER_ADMIN)) {
      where.generatedById = req.user!.id;
    }
    const reports = await prisma.generatedReport.findMany({
      where,
      include: { generatedBy: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return sendSuccess(res, reports);
  } catch (err) {
    return next(err);
  }
});

reportRouter.post('/export', authenticate, async (req, res, next) => {
  try {
    const reportType = req.body.reportType || 'cases';
    const format = req.body.format === 'CSV' ? 'CSV' : 'PDF';
    const filter = req.body.filter || {};

    if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && req.user!.hospitalId) {
      filter.hospitalId = req.user!.hospitalId;
    }

    const result = await exportReport(req.user!.id, reportType, format, filter);
    res.setHeader('Content-Type', result.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.fileName}"`);
    return res.send(result.buffer);
  } catch (err) {
    return next(err);
  }
});
