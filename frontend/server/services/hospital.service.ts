import bcrypt from 'bcryptjs';
import { NotificationCategory, RoleName, VerificationStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AuthenticatedUser } from '../middleware/auth.middleware';
import { AppError } from '../utils/apiResponse';
import { sanitizeText } from '../utils/sanitize';
import { logAudit } from './audit.service';
import { createNotification } from './notification.service';

export async function registerHospital(
  userId: string | undefined,
  input: {
    name: string;
    registrationReference: string;
    hospitalType: string;
    email: string;
    contactNumber: string;
    state: string;
    district: string;
    address: string;
    authorizedCoordinator?: string;
    departments?: string[];
  }
) {
  const hospital = await prisma.$transaction(async (tx) => {
    const created = await tx.hospital.create({
      data: {
        adminUserId: userId ?? null,
        name: sanitizeText(input.name),
        registrationReference: sanitizeText(input.registrationReference),
        hospitalType: sanitizeText(input.hospitalType),
        email: input.email,
        contactNumber: sanitizeText(input.contactNumber),
        state: sanitizeText(input.state),
        district: sanitizeText(input.district),
        address: sanitizeText(input.address),
        authorizedCoordinator: input.authorizedCoordinator ? sanitizeText(input.authorizedCoordinator) : null,
        verificationStatus: VerificationStatus.PENDING, // Always pending until reviewed by Super Admin
      },
    });

    if (input.departments && input.departments.length > 0) {
      await tx.hospitalDepartment.createMany({
        data: input.departments.map((dept) => ({
          hospitalId: created.id,
          name: sanitizeText(dept),
        })),
      });
    }

    return created;
  });

  await createNotification({
    targetRole: RoleName.SUPER_ADMIN,
    category: NotificationCategory.VERIFICATION_UPDATE,
    title: 'New Hospital Registration Pending Review',
    message: `${hospital.name} (${hospital.state}, ${hospital.district}) submitted registration reference ${hospital.registrationReference}.`,
    actionUrl: '/admin/hospitals',
  });

  await logAudit({
    userId,
    action: 'HOSPITAL_REGISTERED',
    entityType: 'Hospital',
    entityId: hospital.id,
    details: `${hospital.name} created with status PENDING`,
  });

  return hospital;
}

export async function listHospitals(
  user: AuthenticatedUser | undefined,
  query: { search?: string; state?: string; status?: string; publicOnly?: boolean }
) {
  const where: any = { deletedAt: null };

  if (query.publicOnly || !user || !user.roles.includes(RoleName.SUPER_ADMIN)) {
    if (!user) {
      where.verificationStatus = VerificationStatus.VERIFIED;
      where.status = 'ACTIVE';
    } else if (query.publicOnly) {
      where.verificationStatus = VerificationStatus.VERIFIED;
      where.status = 'ACTIVE';
    }
  }

  if (query.status) where.verificationStatus = query.status;
  if (query.state) where.state = { contains: query.state, mode: 'insensitive' };
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { district: { contains: query.search, mode: 'insensitive' } },
      { registrationReference: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  return prisma.hospital.findMany({
    where,
    include: {
      departments: { where: { deletedAt: null } },
      _count: {
        select: { doctors: true, coordinators: true, donorProfiles: true, recipientCases: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getHospitalById(id: string) {
  const hospital = await prisma.hospital.findFirst({
    where: { id, deletedAt: null },
    include: {
      departments: { where: { deletedAt: null } },
      doctors: { where: { deletedAt: null }, include: { user: { select: { id: true, fullName: true, email: true, phone: true } } } },
      coordinators: { where: { deletedAt: null }, include: { user: { select: { id: true, fullName: true, email: true, phone: true } } } },
      _count: {
        select: { donorProfiles: true, recipientCases: true, caseRecords: true, appointments: true },
      },
    },
  });
  if (!hospital) throw new AppError('Hospital not found', 404, 'HOSPITAL_NOT_FOUND');
  return hospital;
}

export async function approveOrSuspendHospital(
  id: string,
  adminUserId: string,
  action: 'APPROVE' | 'SUSPEND',
  remarks?: string
) {
  const hospital = await getHospitalById(id);
  const nextVerification =
    action === 'APPROVE' ? VerificationStatus.VERIFIED : VerificationStatus.SUSPENDED;
  const nextStatus = action === 'APPROVE' ? 'ACTIVE' : 'SUSPENDED';

  const updated = await prisma.hospital.update({
    where: { id },
    data: {
      verificationStatus: nextVerification,
      status: nextStatus,
      ...(action === 'APPROVE' ? { verifiedAt: new Date() } : {}),
    },
  });

  if (hospital.adminUserId) {
    await createNotification({
      userId: hospital.adminUserId,
      category: NotificationCategory.VERIFICATION_UPDATE,
      title: `Hospital ${action === 'APPROVE' ? 'Approved' : 'Suspended'}`,
      message: `Hospital "${hospital.name}" status changed to ${nextVerification}. ${remarks || ''}`,
      actionUrl: '/hospital/dashboard',
    });
  }

  await logAudit({
    userId: adminUserId,
    action: `HOSPITAL_${action}`,
    entityType: 'Hospital',
    entityId: id,
    details: remarks,
  });

  return updated;
}

export async function getHospitalDashboardStats(hospitalId: string) {
  const [
    totalDonors,
    totalRecipients,
    pendingDonorVerifications,
    pendingRecipientVerifications,
    activeCases,
    completedCases,
    availableCoordinators,
    upcomingAppointments,
    recentLogs,
  ] = await Promise.all([
    prisma.donorProfile.count({ where: { preferredHospitalId: hospitalId, deletedAt: null } }),
    prisma.recipientProfile.count({ where: { hospitalId, deletedAt: null } }),
    prisma.donorProfile.count({
      where: { preferredHospitalId: hospitalId, verificationStatus: VerificationStatus.PENDING, deletedAt: null },
    }),
    prisma.recipientProfile.count({
      where: { hospitalId, verificationStatus: VerificationStatus.PENDING, deletedAt: null },
    }),
    prisma.caseRecord.count({
      where: { hospitalId, status: { notIn: ['COMPLETED', 'CANCELLED'] }, deletedAt: null },
    }),
    prisma.caseRecord.count({ where: { hospitalId, status: 'COMPLETED', deletedAt: null } }),
    prisma.coordinator.count({ where: { hospitalId, availability: 'AVAILABLE', deletedAt: null } }),
    prisma.appointment.findMany({
      where: { hospitalId, status: 'SCHEDULED', scheduledAt: { gte: new Date() }, deletedAt: null },
      orderBy: { scheduledAt: 'asc' },
      take: 10,
      include: {
        doctor: { include: { user: { select: { fullName: true } } } },
        donorProfile: { select: { fullName: true, donorCode: true } },
        recipientProfile: { select: { fullName: true, caseReferenceNumber: true } },
      },
    }),
    prisma.hospitalVerification.findMany({
      where: { hospitalId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  return {
    totalDonors,
    totalRecipients,
    pendingVerifications: pendingDonorVerifications + pendingRecipientVerifications,
    activeCases,
    completedCases,
    availableCoordinators,
    upcomingAppointments,
    recentLogs,
  };
}

export async function createDoctorForHospital(user: AuthenticatedUser, input: any) {
  if (!user.roles.includes(RoleName.SUPER_ADMIN) && user.hospitalId !== input.hospitalId) {
    throw new AppError('Hospitals can only add doctors to their own institution', 403, 'FORBIDDEN');
  }

  const role = await prisma.role.findUnique({ where: { name: RoleName.DOCTOR } });
  if (!role) throw new AppError('Doctor role missing', 500, 'ROLE_MISSING');

  const passwordHash = await bcrypt.hash(input.password || 'LifeBridge@123', 12);

  return prisma.$transaction(async (tx) => {
    const existingUser = await tx.user.findUnique({ where: { email: input.email } });
    if (existingUser) throw new AppError('Email already registered', 409, 'DUPLICATE_EMAIL');

    const newUser = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: sanitizeText(input.fullName),
        phone: input.phone,
        emailVerified: true,
      },
    });

    await tx.userRole.create({ data: { userId: newUser.id, roleId: role.id } });

    return tx.doctor.create({
      data: {
        userId: newUser.id,
        hospitalId: input.hospitalId,
        registrationNumber: sanitizeText(input.registrationNumber),
        specialization: sanitizeText(input.specialization),
        department: sanitizeText(input.department),
        qualification: input.qualification ? sanitizeText(input.qualification) : null,
        experienceYears: Number(input.experienceYears || 0),
      },
      include: { user: { select: { id: true, fullName: true, email: true, phone: true } }, hospital: { select: { id: true, name: true } } },
    });
  });
}

export async function createCoordinatorForHospital(user: AuthenticatedUser, input: any) {
  if (!user.roles.includes(RoleName.SUPER_ADMIN) && user.hospitalId !== input.hospitalId) {
    throw new AppError('Hospitals can only add coordinators to their own institution', 403, 'FORBIDDEN');
  }

  const role = await prisma.role.findUnique({ where: { name: RoleName.TRANSPLANT_COORDINATOR } });
  if (!role) throw new AppError('Coordinator role missing', 500, 'ROLE_MISSING');

  const passwordHash = await bcrypt.hash(input.password || 'LifeBridge@123', 12);

  return prisma.$transaction(async (tx) => {
    const existingUser = await tx.user.findUnique({ where: { email: input.email } });
    if (existingUser) throw new AppError('Email already registered', 409, 'DUPLICATE_EMAIL');

    const newUser = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: sanitizeText(input.fullName),
        phone: input.phone,
        emailVerified: true,
      },
    });

    await tx.userRole.create({ data: { userId: newUser.id, roleId: role.id } });

    return tx.coordinator.create({
      data: {
        userId: newUser.id,
        hospitalId: input.hospitalId,
        employeeCode: sanitizeText(input.employeeCode),
        department: sanitizeText(input.department || 'Transplant Coordination'),
        shiftInfo: input.shiftInfo ? sanitizeText(input.shiftInfo) : null,
        availability: input.availability || 'AVAILABLE',
      },
      include: { user: { select: { id: true, fullName: true, email: true, phone: true } }, hospital: { select: { id: true, name: true } } },
    });
  });
}
