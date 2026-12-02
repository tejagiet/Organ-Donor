import { CaseStatus, NotificationCategory, RoleName, VerificationStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AuthenticatedUser } from '../middleware/auth.middleware';
import { AppError } from '../utils/apiResponse';
import { generateReferenceCode, sanitizeText } from '../utils/sanitize';
import { logAudit } from './audit.service';
import { createNotification } from './notification.service';

export async function createRecipientProfile(
  userId: string,
  input: {
    fullName: string;
    age: number;
    bloodGroup: any;
    organCategoryId: string;
    hospitalId?: string | null;
    state: string;
    district: string;
    caseSummary: string;
  }
) {
  const existing = await prisma.recipientProfile.findUnique({ where: { userId } });
  if (existing && !existing.deletedAt) {
    throw new AppError('Recipient profile already exists for this account', 409, 'DUPLICATE_RECIPIENT_PROFILE');
  }

  const recipientCode = generateReferenceCode('LBR');
  const caseReferenceNumber = generateReferenceCode('CASE');

  const recipient = await prisma.$transaction(async (tx) => {
    const created = await tx.recipientProfile.create({
      data: {
        userId,
        recipientCode,
        caseReferenceNumber,
        fullName: sanitizeText(input.fullName),
        age: input.age,
        bloodGroup: input.bloodGroup,
        organCategoryId: input.organCategoryId,
        hospitalId: input.hospitalId || null,
        state: sanitizeText(input.state),
        district: sanitizeText(input.district),
        caseSummary: sanitizeText(input.caseSummary),
        verificationStatus: VerificationStatus.PENDING,
      },
    });

    await tx.recipientRequest.create({
      data: {
        recipientProfileId: created.id,
        organCategoryId: input.organCategoryId,
        requestType: 'INITIAL_CASE_REGISTRATION',
        summary: sanitizeText(input.caseSummary),
        status: 'SUBMITTED',
      },
    });

    if (input.hospitalId) {
      const caseRecord = await tx.caseRecord.create({
        data: {
          caseNumber: caseReferenceNumber,
          recipientProfileId: created.id,
          organCategoryId: input.organCategoryId,
          hospitalId: input.hospitalId,
          title: `Demonstration Case – ${sanitizeText(input.fullName)}`,
          description: sanitizeText(input.caseSummary),
          status: CaseStatus.REGISTERED,
        },
      });

      await tx.caseStatusHistory.create({
        data: {
          caseRecordId: caseRecord.id,
          changedById: userId,
          toStatus: CaseStatus.REGISTERED,
          remarks: 'Synthetic demonstration case created by recipient portal',
        },
      });

      await tx.hospitalVerification.create({
        data: {
          hospitalId: input.hospitalId,
          entityType: 'RECIPIENT',
          recipientProfileId: created.id,
          verificationStatus: VerificationStatus.PENDING,
          remarks: 'Awaiting hospital verification',
        },
      });
    }

    return created;
  });

  await createNotification({
    userId,
    category: NotificationCategory.REGISTRATION_CONFIRMATION,
    title: 'Recipient Demonstration Case Registered',
    message: `Case reference ${recipient.caseReferenceNumber} has been submitted for hospital review.`,
    actionUrl: '/recipient/dashboard',
  });

  await logAudit({
    userId,
    action: 'RECIPIENT_REGISTERED',
    entityType: 'RecipientProfile',
    entityId: recipient.id,
    details: `Case ${recipient.caseReferenceNumber}`,
  });

  return getRecipientById(recipient.id);
}

export async function listRecipients(
  user: AuthenticatedUser,
  query: { search?: string; status?: string; bloodGroup?: string; page?: number; limit?: number }
) {
  const page = Math.max(1, Number(query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
  const where: any = { deletedAt: null };

  if (user.roles.includes(RoleName.ORGAN_RECIPIENT) && !user.roles.includes(RoleName.SUPER_ADMIN)) {
    where.userId = user.id;
  } else if (user.roles.includes(RoleName.DOCTOR) && !user.roles.includes(RoleName.SUPER_ADMIN)) {
    where.OR = [{ assignedDoctorId: user.doctorId }, ...(user.hospitalId ? [{ hospitalId: user.hospitalId }] : [])];
  } else if (
    (user.roles.includes(RoleName.HOSPITAL_ADMIN) || user.roles.includes(RoleName.TRANSPLANT_COORDINATOR)) &&
    !user.roles.includes(RoleName.SUPER_ADMIN)
  ) {
    if (!user.hospitalId) return { items: [], total: 0, page, limit };
    where.hospitalId = user.hospitalId;
  }

  if (query.status) where.verificationStatus = query.status;
  if (query.bloodGroup) where.bloodGroup = query.bloodGroup;
  if (query.search) {
    where.AND = [
      {
        OR: [
          { fullName: { contains: query.search, mode: 'insensitive' } },
          { recipientCode: { contains: query.search, mode: 'insensitive' } },
          { caseReferenceNumber: { contains: query.search, mode: 'insensitive' } },
        ],
      },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.recipientProfile.findMany({
      where,
      include: {
        organCategory: true,
        hospital: { select: { id: true, name: true, state: true, district: true } },
        assignedDoctor: { include: { user: { select: { fullName: true, email: true } } } },
        assignedCoordinator: { include: { user: { select: { fullName: true, email: true } } } },
        caseRecords: {
          orderBy: { createdAt: 'desc' },
          include: { documents: { where: { deletedAt: null } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.recipientProfile.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function getRecipientById(id: string) {
  const recipient = await prisma.recipientProfile.findFirst({
    where: { id, deletedAt: null },
    include: {
      organCategory: true,
      hospital: { select: { id: true, name: true, registrationReference: true, state: true, district: true, email: true } },
      assignedDoctor: { include: { user: { select: { fullName: true, email: true } } } },
      assignedCoordinator: { include: { user: { select: { fullName: true, email: true } } } },
      requests: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, include: { organCategory: true } },
      caseRecords: {
        where: { deletedAt: null },
        include: {
          statusHistory: { orderBy: { createdAt: 'desc' }, include: { changedBy: { select: { fullName: true } } } },
          documents: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } },
        },
      },
      appointments: {
        where: { deletedAt: null },
        orderBy: { scheduledAt: 'desc' },
        include: { hospital: { select: { id: true, name: true } } },
      },
      verifications: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!recipient) throw new AppError('Recipient profile not found', 404, 'RECIPIENT_NOT_FOUND');
  return recipient;
}

export function assertRecipientAccess(
  user: AuthenticatedUser,
  recipient: { userId: string; hospitalId: string | null; assignedDoctorId: string | null }
) {
  if (user.roles.includes(RoleName.SUPER_ADMIN)) return;
  if (user.roles.includes(RoleName.ORGAN_RECIPIENT) && recipient.userId === user.id) return;
  if (
    (user.roles.includes(RoleName.HOSPITAL_ADMIN) ||
      user.roles.includes(RoleName.TRANSPLANT_COORDINATOR) ||
      user.roles.includes(RoleName.DOCTOR)) &&
    user.hospitalId &&
    recipient.hospitalId === user.hospitalId
  ) {
    return;
  }
  throw new AppError('Unauthorized access to recipient record', 403, 'FORBIDDEN');
}

export async function updateRecipientProfile(id: string, user: AuthenticatedUser, input: any) {
  const existing = await getRecipientById(id);
  assertRecipientAccess(user, existing);

  await prisma.$transaction(async (tx) => {
    await tx.recipientProfile.update({
      where: { id },
      data: {
        ...(input.fullName ? { fullName: sanitizeText(input.fullName) } : {}),
        ...(input.age ? { age: Number(input.age) } : {}),
        ...(input.hospitalId !== undefined ? { hospitalId: input.hospitalId } : {}),
        ...(input.assignedDoctorId !== undefined ? { assignedDoctorId: input.assignedDoctorId } : {}),
        ...(input.assignedCoordinatorId !== undefined ? { assignedCoordinatorId: input.assignedCoordinatorId } : {}),
        ...(input.state ? { state: sanitizeText(input.state) } : {}),
        ...(input.district ? { district: sanitizeText(input.district) } : {}),
        ...(input.caseSummary ? { caseSummary: sanitizeText(input.caseSummary) } : {}),
      },
    });

    if (input.assignedDoctorId || input.assignedCoordinatorId) {
      await tx.caseRecord.updateMany({
        where: { recipientProfileId: id },
        data: {
          ...(input.assignedDoctorId !== undefined ? { doctorId: input.assignedDoctorId } : {}),
          ...(input.assignedCoordinatorId !== undefined ? { coordinatorId: input.assignedCoordinatorId } : {}),
        },
      });
    }
  });

  await logAudit({
    userId: user.id,
    action: 'RECIPIENT_UPDATED',
    entityType: 'RecipientProfile',
    entityId: id,
  });

  return getRecipientById(id);
}

export async function verifyRecipientProfile(
  id: string,
  user: AuthenticatedUser,
  input: { status: VerificationStatus; remarks?: string }
) {
  const recipient = await getRecipientById(id);
  if (!user.roles.includes(RoleName.SUPER_ADMIN)) {
    if (!user.hospitalId || recipient.hospitalId !== user.hospitalId) {
      throw new AppError('Hospitals can only verify recipient records assigned to them', 403, 'FORBIDDEN');
    }
  }

  const hospitalId = recipient.hospitalId || user.hospitalId;

  await prisma.$transaction(async (tx) => {
    await tx.recipientProfile.update({
      where: { id },
      data: { verificationStatus: input.status },
    });

    if (hospitalId) {
      await tx.hospitalVerification.create({
        data: {
          hospitalId,
          entityType: 'RECIPIENT',
          recipientProfileId: id,
          reviewerUserId: user.id,
          verificationStatus: input.status,
          remarks: input.remarks ? sanitizeText(input.remarks) : `Recipient record ${input.status}`,
          reviewedAt: new Date(),
        },
      });
    }

    if (input.status === VerificationStatus.VERIFIED) {
      await tx.caseRecord.updateMany({
        where: { recipientProfileId: id, status: CaseStatus.REGISTERED },
        data: { status: CaseStatus.VERIFIED },
      });
    }
  });

  await createNotification({
    userId: recipient.userId,
    category: NotificationCategory.VERIFICATION_UPDATE,
    title: `Case Verification ${input.status}`,
    message: `Your recipient case (${recipient.caseReferenceNumber}) verification status is now ${input.status}.`,
    actionUrl: '/recipient/dashboard',
  });

  await logAudit({
    userId: user.id,
    action: 'RECIPIENT_VERIFIED',
    entityType: 'RecipientProfile',
    entityId: id,
    details: `Status: ${input.status}`,
  });

  return getRecipientById(id);
}

export async function createRecipientRequest(
  recipientId: string,
  user: AuthenticatedUser,
  input: { organCategoryId: string; requestType: string; summary: string }
) {
  const recipient = await getRecipientById(recipientId);
  assertRecipientAccess(user, recipient);

  const reqRecord = await prisma.recipientRequest.create({
    data: {
      recipientProfileId: recipientId,
      organCategoryId: input.organCategoryId,
      requestType: sanitizeText(input.requestType),
      summary: sanitizeText(input.summary),
      status: 'SUBMITTED',
    },
    include: { organCategory: true },
  });

  await logAudit({
    userId: user.id,
    action: 'RECIPIENT_REQUEST_CREATED',
    entityType: 'RecipientRequest',
    entityId: reqRecord.id,
  });

  return reqRecord;
}

export async function cancelRecipientRequest(requestId: string, user: AuthenticatedUser) {
  const existing = await prisma.recipientRequest.findUnique({
    where: { id: requestId },
    include: { recipientProfile: true },
  });
  if (!existing) throw new AppError('Request not found', 404, 'NOT_FOUND');
  assertRecipientAccess(user, existing.recipientProfile);

  return prisma.recipientRequest.update({
    where: { id: requestId },
    data: { status: 'CANCELLED', cancelledAt: new Date() },
  });
}
