import { CaseStatus, NotificationCategory, RoleName } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AuthenticatedUser } from '../middleware/auth.middleware';
import { AppError } from '../utils/apiResponse';
import { generateReferenceCode, sanitizeText } from '../utils/sanitize';
import { logAudit } from './audit.service';
import { createNotification } from './notification.service';

export async function listCases(
  user: AuthenticatedUser,
  query: { status?: string; search?: string; hospitalId?: string; page?: number; limit?: number }
) {
  const page = Math.max(1, Number(query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
  const where: any = { deletedAt: null };

  if (user.roles.includes(RoleName.ORGAN_RECIPIENT) && !user.roles.includes(RoleName.SUPER_ADMIN)) {
    if (!user.recipientProfileId) return { items: [], total: 0, page, limit };
    where.recipientProfileId = user.recipientProfileId;
  } else if (user.roles.includes(RoleName.DOCTOR) && !user.roles.includes(RoleName.SUPER_ADMIN)) {
    where.OR = [{ doctorId: user.doctorId }, ...(user.hospitalId ? [{ hospitalId: user.hospitalId }] : [])];
  } else if (
    (user.roles.includes(RoleName.HOSPITAL_ADMIN) || user.roles.includes(RoleName.TRANSPLANT_COORDINATOR)) &&
    !user.roles.includes(RoleName.SUPER_ADMIN)
  ) {
    if (!user.hospitalId) return { items: [], total: 0, page, limit };
    where.hospitalId = user.hospitalId;
  } else if (query.hospitalId) {
    where.hospitalId = query.hospitalId;
  }

  if (query.status) where.status = query.status;
  if (query.search) {
    where.AND = [
      {
        OR: [
          { caseNumber: { contains: query.search, mode: 'insensitive' } },
          { title: { contains: query.search, mode: 'insensitive' } },
        ],
      },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.caseRecord.findMany({
      where,
      include: {
        recipientProfile: { select: { id: true, fullName: true, recipientCode: true, bloodGroup: true, age: true, verificationStatus: true } },
        organCategory: true,
        hospital: { select: { id: true, name: true, state: true, district: true } },
        doctor: { include: { user: { select: { fullName: true, email: true } } } },
        coordinator: { include: { user: { select: { fullName: true, email: true } } } },
        documents: { where: { deletedAt: null } },
        statusHistory: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.caseRecord.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function getCaseById(id: string) {
  const record = await prisma.caseRecord.findFirst({
    where: { id, deletedAt: null },
    include: {
      recipientProfile: true,
      organCategory: true,
      hospital: true,
      doctor: { include: { user: { select: { fullName: true, email: true } } } },
      coordinator: { include: { user: { select: { fullName: true, email: true } } } },
      documents: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } },
      statusHistory: { orderBy: { createdAt: 'desc' }, include: { changedBy: { select: { fullName: true } } } },
      appointments: { where: { deletedAt: null }, orderBy: { scheduledAt: 'desc' } },
      referrals: {
        where: { deletedAt: null },
        include: {
          fromHospital: { select: { id: true, name: true } },
          toHospital: { select: { id: true, name: true } },
        },
      },
    },
  });
  if (!record) throw new AppError('Case record not found', 404, 'CASE_NOT_FOUND');
  return record;
}

export async function createCaseRecord(user: AuthenticatedUser, input: any) {
  if (!user.roles.includes(RoleName.SUPER_ADMIN) && user.hospitalId && input.hospitalId !== user.hospitalId) {
    throw new AppError('Cannot create a case for another hospital', 403, 'FORBIDDEN');
  }

  const caseNumber = generateReferenceCode('CASE');
  const created = await prisma.$transaction(async (tx) => {
    const c = await tx.caseRecord.create({
      data: {
        caseNumber,
        recipientProfileId: input.recipientProfileId,
        organCategoryId: input.organCategoryId,
        hospitalId: input.hospitalId,
        doctorId: input.doctorId || null,
        coordinatorId: input.coordinatorId || null,
        title: sanitizeText(input.title),
        description: input.description ? sanitizeText(input.description) : null,
        status: CaseStatus.REGISTERED,
      },
    });

    await tx.caseStatusHistory.create({
      data: {
        caseRecordId: c.id,
        changedById: user.id,
        toStatus: CaseStatus.REGISTERED,
        remarks: 'Case record initialized',
      },
    });

    return c;
  });

  await logAudit({
    userId: user.id,
    action: 'CASE_CREATED',
    entityType: 'CaseRecord',
    entityId: created.id,
    details: created.caseNumber,
  });

  return getCaseById(created.id);
}

export async function updateCaseStatus(id: string, user: AuthenticatedUser, input: any) {
  const existing = await getCaseById(id);

  if (
    !user.roles.includes(RoleName.SUPER_ADMIN) &&
    user.hospitalId &&
    existing.hospitalId !== user.hospitalId
  ) {
    throw new AppError('You are not authorized to update cases outside your hospital', 403, 'FORBIDDEN');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const c = await tx.caseRecord.update({
      where: { id },
      data: {
        status: input.status,
        ...(input.reviewStatus ? { reviewStatus: sanitizeText(input.reviewStatus) } : {}),
        ...(input.doctorNotes !== undefined ? { doctorNotes: sanitizeText(input.doctorNotes) } : {}),
        ...(input.coordinatorNotes !== undefined ? { coordinatorNotes: sanitizeText(input.coordinatorNotes) } : {}),
        ...(input.doctorId !== undefined ? { doctorId: input.doctorId } : {}),
        ...(input.coordinatorId !== undefined ? { coordinatorId: input.coordinatorId } : {}),
      },
    });

    await tx.caseStatusHistory.create({
      data: {
        caseRecordId: id,
        changedById: user.id,
        fromStatus: existing.status,
        toStatus: input.status,
        remarks: input.remarks ? sanitizeText(input.remarks) : `Status transitioned to ${input.status}`,
      },
    });

    if (input.doctorId || input.coordinatorId) {
      await tx.recipientProfile.update({
        where: { id: existing.recipientProfileId },
        data: {
          ...(input.doctorId !== undefined ? { assignedDoctorId: input.doctorId } : {}),
          ...(input.coordinatorId !== undefined ? { assignedCoordinatorId: input.coordinatorId } : {}),
        },
      });
    }

    return c;
  });

  await createNotification({
    userId: existing.recipientProfile.userId,
    category: NotificationCategory.CASE_STATUS_CHANGE,
    title: `Case ${existing.caseNumber} Status Updated`,
    message: `Case status changed from ${existing.status} to ${input.status}.`,
    actionUrl: '/recipient/dashboard',
  });

  await logAudit({
    userId: user.id,
    action: 'CASE_STATUS_UPDATED',
    entityType: 'CaseRecord',
    entityId: id,
    details: `${existing.status} -> ${input.status}`,
  });

  return getCaseById(updated.id);
}

export async function createAppointment(user: AuthenticatedUser, input: any) {
  if (!user.roles.includes(RoleName.SUPER_ADMIN) && user.hospitalId && input.hospitalId !== user.hospitalId) {
    throw new AppError('Cannot schedule appointment for another hospital', 403, 'FORBIDDEN');
  }

  const appointmentCode = generateReferenceCode('APT');
  const apt = await prisma.appointment.create({
    data: {
      appointmentCode,
      hospitalId: input.hospitalId,
      donorProfileId: input.donorProfileId || null,
      recipientProfileId: input.recipientProfileId || null,
      caseRecordId: input.caseRecordId || null,
      doctorId: input.doctorId || null,
      coordinatorId: input.coordinatorId || null,
      title: sanitizeText(input.title),
      purpose: sanitizeText(input.purpose),
      scheduledAt: new Date(input.scheduledAt),
      location: input.location ? sanitizeText(input.location) : null,
      notes: input.notes ? sanitizeText(input.notes) : null,
    },
    include: {
      hospital: { select: { id: true, name: true } },
      donorProfile: { select: { id: true, userId: true, fullName: true, donorCode: true } },
      recipientProfile: { select: { id: true, userId: true, fullName: true, caseReferenceNumber: true } },
    },
  });

  const targetUserId = apt.donorProfile?.userId || apt.recipientProfile?.userId;
  if (targetUserId) {
    await createNotification({
      userId: targetUserId,
      category: NotificationCategory.APPOINTMENT_UPDATE,
      title: `Appointment Scheduled (${apt.appointmentCode})`,
      message: `${apt.title} scheduled at ${apt.hospital.name} on ${apt.scheduledAt.toISOString().split('T')[0]}.`,
    });
  }

  await logAudit({
    userId: user.id,
    action: 'APPOINTMENT_CREATED',
    entityType: 'Appointment',
    entityId: apt.id,
    details: apt.appointmentCode,
  });

  return apt;
}
