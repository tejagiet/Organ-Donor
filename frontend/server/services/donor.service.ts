import { NotificationCategory, RoleName, VerificationStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AuthenticatedUser } from '../middleware/auth.middleware';
import { AppError } from '../utils/apiResponse';
import { calculateAge, generateReferenceCode, sanitizeText } from '../utils/sanitize';
import { logAudit } from './audit.service';
import { createNotification } from './notification.service';

export async function createDonorProfile(
  userId: string,
  input: {
    fullName: string;
    dateOfBirth: Date;
    bloodGroup: any;
    email: string;
    mobileNumber: string;
    state: string;
    district: string;
    address: string;
    emergencyContact: string;
    preferredHospitalId?: string | null;
    organCategoryIds: string[];
    acknowledgedDemo: boolean;
    acknowledgedNonLegal: boolean;
  }
) {
  const age = calculateAge(new Date(input.dateOfBirth));
  if (age < 18) {
    throw new AppError(
      'Users under 18 may view educational resources but cannot enter a donation authorization workflow.',
      400,
      'UNDERAGE_DONOR_RESTRICTED'
    );
  }

  const existing = await prisma.donorProfile.findUnique({ where: { userId } });
  if (existing && !existing.deletedAt) {
    throw new AppError('Donor profile already exists for this account', 409, 'DUPLICATE_DONOR_PROFILE');
  }

  const donorCode = generateReferenceCode('LBD');

  const donor = await prisma.$transaction(async (tx) => {
    const created = await tx.donorProfile.create({
      data: {
        userId,
        donorCode,
        fullName: sanitizeText(input.fullName),
        dateOfBirth: new Date(input.dateOfBirth),
        bloodGroup: input.bloodGroup,
        email: input.email,
        mobileNumber: sanitizeText(input.mobileNumber),
        state: sanitizeText(input.state),
        district: sanitizeText(input.district),
        address: sanitizeText(input.address),
        emergencyContact: sanitizeText(input.emergencyContact),
        preferredHospitalId: input.preferredHospitalId || null,
        verificationStatus: VerificationStatus.PENDING,
        consentStatus: 'ACTIVE',
      },
    });

    await tx.donorPreference.createMany({
      data: input.organCategoryIds.map((organCategoryId) => ({
        donorProfileId: created.id,
        organCategoryId,
      })),
    });

    await tx.donorConsentRecord.create({
      data: {
        donorProfileId: created.id,
        acknowledgedDemo: input.acknowledgedDemo,
        acknowledgedNonLegal: input.acknowledgedNonLegal,
        donationScope: 'EDUCATIONAL_PLEDGE',
        status: 'ACTIVE',
      },
    });

    if (input.preferredHospitalId) {
      await tx.hospitalVerification.create({
        data: {
          hospitalId: input.preferredHospitalId,
          entityType: 'DONOR',
          donorProfileId: created.id,
          verificationStatus: VerificationStatus.PENDING,
          remarks: 'Awaiting hospital verification (academic demonstration)',
        },
      });
    }

    return created;
  });

  await createNotification({
    userId,
    category: NotificationCategory.REGISTRATION_CONFIRMATION,
    title: 'Donor Demonstration Profile Registered',
    message: `Your LifeBridge Donor ID ${donor.donorCode} has been recorded for academic demonstration.`,
    actionUrl: '/donor/dashboard',
    sendEmailTo: donor.email,
  });

  await logAudit({
    userId,
    action: 'DONOR_REGISTERED',
    entityType: 'DonorProfile',
    entityId: donor.id,
    details: `Created donor ${donor.donorCode}`,
  });

  return getDonorById(donor.id);
}

export async function listDonors(
  user: AuthenticatedUser,
  query: { search?: string; status?: string; bloodGroup?: string; state?: string; page?: number; limit?: number }
) {
  const page = Math.max(1, Number(query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
  const where: any = { deletedAt: null };

  if (user.roles.includes(RoleName.ORGAN_DONOR) && !user.roles.includes(RoleName.SUPER_ADMIN)) {
    where.userId = user.id;
  } else if (
    (user.roles.includes(RoleName.HOSPITAL_ADMIN) ||
      user.roles.includes(RoleName.TRANSPLANT_COORDINATOR) ||
      user.roles.includes(RoleName.DOCTOR)) &&
    !user.roles.includes(RoleName.SUPER_ADMIN)
  ) {
    if (!user.hospitalId) {
      return { items: [], total: 0, page, limit };
    }
    where.preferredHospitalId = user.hospitalId;
  }

  if (query.status) where.verificationStatus = query.status;
  if (query.bloodGroup) where.bloodGroup = query.bloodGroup;
  if (query.state) where.state = { contains: query.state, mode: 'insensitive' };
  if (query.search) {
    where.OR = [
      { fullName: { contains: query.search, mode: 'insensitive' } },
      { donorCode: { contains: query.search, mode: 'insensitive' } },
      { district: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.donorProfile.findMany({
      where,
      include: {
        preferredHospital: { select: { id: true, name: true, state: true, district: true } },
        preferences: { include: { organCategory: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.donorProfile.count({ where }),
  ]);

  return { items, total, page, limit };
}

export async function getDonorById(id: string) {
  const donor = await prisma.donorProfile.findFirst({
    where: { id, deletedAt: null },
    include: {
      preferredHospital: { select: { id: true, name: true, registrationReference: true, state: true, district: true } },
      preferences: { where: { status: 'ACTIVE' }, include: { organCategory: true } },
      consentRecords: { orderBy: { createdAt: 'desc' } },
      appointments: { orderBy: { scheduledAt: 'desc' }, include: { hospital: { select: { id: true, name: true } } } },
      verifications: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!donor) throw new AppError('Donor profile not found', 404, 'DONOR_NOT_FOUND');
  return donor;
}

export function assertDonorAccess(user: AuthenticatedUser, donor: { userId: string; preferredHospitalId: string | null }) {
  if (user.roles.includes(RoleName.SUPER_ADMIN)) return;
  if (user.roles.includes(RoleName.ORGAN_DONOR) && donor.userId === user.id) return;
  if (
    (user.roles.includes(RoleName.HOSPITAL_ADMIN) ||
      user.roles.includes(RoleName.TRANSPLANT_COORDINATOR)) &&
    user.hospitalId &&
    donor.preferredHospitalId === user.hospitalId
  ) {
    return;
  }
  throw new AppError('You are not authorized to access this donor profile', 403, 'FORBIDDEN');
}

export async function updateDonorProfile(id: string, user: AuthenticatedUser, input: any) {
  const existing = await getDonorById(id);
  assertDonorAccess(user, existing);

  if (existing.consentStatus === 'WITHDRAWN') {
    throw new AppError('Withdrawn donor registrations cannot be modified', 400, 'DONOR_WITHDRAWN');
  }

  await prisma.$transaction(async (tx) => {
    await tx.donorProfile.update({
      where: { id },
      data: {
        ...(input.fullName ? { fullName: sanitizeText(input.fullName) } : {}),
        ...(input.mobileNumber ? { mobileNumber: sanitizeText(input.mobileNumber) } : {}),
        ...(input.state ? { state: sanitizeText(input.state) } : {}),
        ...(input.district ? { district: sanitizeText(input.district) } : {}),
        ...(input.address ? { address: sanitizeText(input.address) } : {}),
        ...(input.emergencyContact ? { emergencyContact: sanitizeText(input.emergencyContact) } : {}),
        ...(input.preferredHospitalId !== undefined ? { preferredHospitalId: input.preferredHospitalId } : {}),
        ...(input.consentStatus ? { consentStatus: input.consentStatus } : {}),
      },
    });

    if (Array.isArray(input.organCategoryIds)) {
      await tx.donorPreference.deleteMany({ where: { donorProfileId: id } });
      await tx.donorPreference.createMany({
        data: input.organCategoryIds.map((organCategoryId: string) => ({
          donorProfileId: id,
          organCategoryId,
        })),
      });
    }
  });

  await logAudit({
    userId: user.id,
    action: 'DONOR_UPDATED',
    entityType: 'DonorProfile',
    entityId: id,
  });

  return getDonorById(id);
}

export async function verifyDonorProfile(
  id: string,
  user: AuthenticatedUser,
  input: { status: VerificationStatus; remarks?: string }
) {
  const donor = await getDonorById(id);
  if (!user.roles.includes(RoleName.SUPER_ADMIN)) {
    if (!user.hospitalId || donor.preferredHospitalId !== user.hospitalId) {
      throw new AppError('Hospitals can only verify donors registered with their institution', 403, 'FORBIDDEN');
    }
  }

  const hospitalId = donor.preferredHospitalId || user.hospitalId;

  await prisma.$transaction(async (tx) => {
    await tx.donorProfile.update({
      where: { id },
      data: { verificationStatus: input.status },
    });

    if (hospitalId) {
      await tx.hospitalVerification.create({
        data: {
          hospitalId,
          entityType: 'DONOR',
          donorProfileId: id,
          reviewerUserId: user.id,
          verificationStatus: input.status,
          remarks: input.remarks ? sanitizeText(input.remarks) : `Status updated to ${input.status}`,
          reviewedAt: new Date(),
        },
      });
    }
  });

  await createNotification({
    userId: donor.userId,
    category: NotificationCategory.VERIFICATION_UPDATE,
    title: `Donor Verification ${input.status}`,
    message: `Your donor demonstration record (${donor.donorCode}) verification status is now ${input.status}.`,
    actionUrl: '/donor/dashboard',
  });

  await logAudit({
    userId: user.id,
    action: 'DONOR_VERIFIED',
    entityType: 'DonorProfile',
    entityId: id,
    details: `Verification set to ${input.status}`,
  });

  return getDonorById(id);
}

export async function withdrawDonorProfile(id: string, user: AuthenticatedUser, reason: string) {
  const donor = await getDonorById(id);
  if (!user.roles.includes(RoleName.SUPER_ADMIN) && donor.userId !== user.id) {
    throw new AppError('Only the donor or Super Admin can withdraw this registration', 403, 'FORBIDDEN');
  }

  await prisma.$transaction([
    prisma.donorProfile.update({
      where: { id },
      data: {
        consentStatus: 'WITHDRAWN',
        status: 'WITHDRAWN',
        withdrawnAt: new Date(),
        withdrawalReason: sanitizeText(reason),
      },
    }),
    prisma.donorConsentRecord.updateMany({
      where: { donorProfileId: id, status: 'ACTIVE' },
      data: { status: 'WITHDRAWN', withdrawnAt: new Date(), notes: sanitizeText(reason) },
    }),
  ]);

  await createNotification({
    userId: donor.userId,
    category: NotificationCategory.ADMINISTRATIVE_MESSAGE,
    title: 'Donor Registration Withdrawn',
    message: `Your donor demonstration registration (${donor.donorCode}) has been withdrawn as requested.`,
  });

  await logAudit({
    userId: user.id,
    action: 'DONOR_WITHDRAWN',
    entityType: 'DonorProfile',
    entityId: id,
    details: reason,
  });

  return getDonorById(id);
}
