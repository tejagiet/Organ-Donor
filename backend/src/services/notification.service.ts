import { NotificationCategory, RoleName } from '@prisma/client';
import { prisma } from '../config/prisma';
import { sendOptionalEmail } from '../utils/mailer';

export async function createNotification(params: {
  userId?: string | null;
  targetRole?: RoleName | null;
  category: NotificationCategory;
  title: string;
  message: string;
  actionUrl?: string;
  sendEmailTo?: string;
}) {
  const notification = await prisma.notification.create({
    data: {
      userId: params.userId ?? null,
      targetRole: params.targetRole ?? null,
      category: params.category,
      title: params.title,
      message: params.message,
      actionUrl: params.actionUrl,
    },
  });

  if (params.sendEmailTo) {
    await sendOptionalEmail({
      to: params.sendEmailTo,
      subject: `[LifeBridge] ${params.title}`,
      html: `<p>${params.message}</p><p><small>Academic Demonstration Platform</small></p>`,
    });
  }

  return notification;
}

export async function getUserNotifications(userId: string, roles: RoleName[]) {
  const notifications = await prisma.notification.findMany({
    where: {
      status: 'ACTIVE',
      OR: [
        { userId },
        { targetRole: { in: roles } },
        { userId: null, targetRole: null },
      ],
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return { notifications, unreadCount };
}

export async function markNotificationRead(notificationId: string, userId: string, roles: RoleName[]) {
  const existing = await prisma.notification.findFirst({
    where: {
      id: notificationId,
      OR: [{ userId }, { targetRole: { in: roles } }, { userId: null, targetRole: null }],
    },
  });
  if (!existing) return null;

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true, readAt: new Date() },
  });
}

export async function markAllNotificationsRead(userId: string, roles: RoleName[]) {
  return prisma.notification.updateMany({
    where: {
      isRead: false,
      OR: [{ userId }, { targetRole: { in: roles } }, { userId: null, targetRole: null }],
    },
    data: { isRead: true, readAt: new Date() },
  });
}
