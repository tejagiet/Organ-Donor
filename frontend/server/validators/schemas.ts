import { z } from 'zod';
import {
  BloodGroup,
  CaseStatus,
  ContentStatus,
  NotificationCategory,
  RoleName,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';

export const registerSchema = z.object({
  email: z.string().email('Valid email address is required').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  fullName: z.string().min(2, 'Full name is required').max(120),
  phone: z.string().min(7).max(20).optional(),
  role: z
    .enum([
      RoleName.ORGAN_DONOR,
      RoleName.ORGAN_RECIPIENT,
      RoleName.HOSPITAL_ADMIN,
      RoleName.DOCTOR,
      RoleName.TRANSPLANT_COORDINATOR,
    ])
    .default(RoleName.ORGAN_DONOR),
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email().toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z
    .string()
    .min(8)
    .regex(/[A-Z]/, 'Must include an uppercase letter')
    .regex(/[0-9]/, 'Must include a number'),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(10),
});

export const createDonorSchema = z.object({
  fullName: z.string().min(2).max(120),
  dateOfBirth: z.coerce.date(),
  bloodGroup: z.nativeEnum(BloodGroup),
  email: z.string().email().toLowerCase(),
  mobileNumber: z.string().min(8).max(20),
  state: z.string().min(2).max(80),
  district: z.string().min(2).max(80),
  address: z.string().min(5).max(300),
  emergencyContact: z.string().min(4).max(120),
  preferredHospitalId: z.string().uuid().optional().nullable(),
  organCategoryIds: z.array(z.string().uuid()).min(1, 'Select at least one donation preference'),
  acknowledgedDemo: z.literal(true, {
    errorMap: () => ({ message: 'You must acknowledge that this is an academic demonstration' }),
  }),
  acknowledgedNonLegal: z.literal(true, {
    errorMap: () => ({ message: 'You must acknowledge this does not constitute official medical/legal authorization' }),
  }),
});

export const updateDonorSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  mobileNumber: z.string().min(8).max(20).optional(),
  state: z.string().min(2).max(80).optional(),
  district: z.string().min(2).max(80).optional(),
  address: z.string().min(5).max(300).optional(),
  emergencyContact: z.string().min(4).max(120).optional(),
  preferredHospitalId: z.string().uuid().optional().nullable(),
  organCategoryIds: z.array(z.string().uuid()).min(1).optional(),
  consentStatus: z.enum(['ACTIVE', 'PAUSED']).optional(),
});

export const verifyEntitySchema = z.object({
  status: z.enum([VerificationStatus.VERIFIED, VerificationStatus.REJECTED, VerificationStatus.SUSPENDED]),
  remarks: z.string().max(500).optional(),
});

export const withdrawDonorSchema = z.object({
  reason: z.string().min(3).max(500).default('Voluntary withdrawal from academic demonstration'),
});

export const createRecipientSchema = z.object({
  fullName: z.string().min(2).max(120),
  age: z.coerce.number().int().min(1).max(115),
  bloodGroup: z.nativeEnum(BloodGroup),
  organCategoryId: z.string().uuid(),
  hospitalId: z.string().uuid().optional().nullable(),
  state: z.string().min(2).max(80),
  district: z.string().min(2).max(80),
  caseSummary: z.string().min(10).max(1500),
});

export const updateRecipientSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  age: z.coerce.number().int().min(1).max(115).optional(),
  hospitalId: z.string().uuid().optional().nullable(),
  assignedDoctorId: z.string().uuid().optional().nullable(),
  assignedCoordinatorId: z.string().uuid().optional().nullable(),
  state: z.string().min(2).max(80).optional(),
  district: z.string().min(2).max(80).optional(),
  caseSummary: z.string().min(5).max(1500).optional(),
});

export const createRecipientRequestSchema = z.object({
  organCategoryId: z.string().uuid(),
  requestType: z.string().min(2).max(60).default('ASSISTANCE_DEMO'),
  summary: z.string().min(10).max(1000),
});

export const createHospitalSchema = z.object({
  name: z.string().min(3).max(150),
  registrationReference: z.string().min(4).max(80),
  hospitalType: z.string().min(2).max(80),
  email: z.string().email().toLowerCase(),
  contactNumber: z.string().min(7).max(20),
  state: z.string().min(2).max(80),
  district: z.string().min(2).max(80),
  address: z.string().min(5).max(300),
  authorizedCoordinator: z.string().min(2).max(120).optional(),
  departments: z.array(z.string().min(2).max(100)).optional(),
});

export const updateHospitalSchema = createHospitalSchema.partial();

export const createDoctorSchema = z.object({
  email: z.string().email().toLowerCase(),
  fullName: z.string().min(2).max(120),
  phone: z.string().min(7).max(20).optional(),
  password: z.string().min(8).optional(),
  hospitalId: z.string().uuid(),
  registrationNumber: z.string().min(4).max(60),
  specialization: z.string().min(2).max(120),
  department: z.string().min(2).max(120),
  qualification: z.string().max(150).optional(),
  experienceYears: z.coerce.number().int().min(0).max(65).default(0),
});

export const createCoordinatorSchema = z.object({
  email: z.string().email().toLowerCase(),
  fullName: z.string().min(2).max(120),
  phone: z.string().min(7).max(20).optional(),
  password: z.string().min(8).optional(),
  hospitalId: z.string().uuid(),
  employeeCode: z.string().min(3).max(60),
  department: z.string().min(2).max(120).default('Transplant Coordination'),
  shiftInfo: z.string().max(120).optional(),
  availability: z.enum(['AVAILABLE', 'BUSY', 'OFF_DUTY']).default('AVAILABLE'),
});

export const createCaseSchema = z.object({
  recipientProfileId: z.string().uuid(),
  organCategoryId: z.string().uuid(),
  hospitalId: z.string().uuid(),
  doctorId: z.string().uuid().optional().nullable(),
  coordinatorId: z.string().uuid().optional().nullable(),
  title: z.string().min(4).max(180),
  description: z.string().max(1500).optional(),
});

export const updateCaseStatusSchema = z.object({
  status: z.nativeEnum(CaseStatus),
  reviewStatus: z.string().max(80).optional(),
  remarks: z.string().max(500).optional(),
  doctorNotes: z.string().max(2000).optional(),
  coordinatorNotes: z.string().max(2000).optional(),
  doctorId: z.string().uuid().optional().nullable(),
  coordinatorId: z.string().uuid().optional().nullable(),
});

export const createAppointmentSchema = z.object({
  hospitalId: z.string().uuid(),
  donorProfileId: z.string().uuid().optional().nullable(),
  recipientProfileId: z.string().uuid().optional().nullable(),
  caseRecordId: z.string().uuid().optional().nullable(),
  doctorId: z.string().uuid().optional().nullable(),
  coordinatorId: z.string().uuid().optional().nullable(),
  title: z.string().min(3).max(150),
  purpose: z.string().min(4).max(400),
  scheduledAt: z.coerce.date(),
  location: z.string().max(150).optional(),
  notes: z.string().max(500).optional(),
});

export const updateAppointmentSchema = z.object({
  status: z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED']).optional(),
  scheduledAt: z.coerce.date().optional(),
  location: z.string().max(150).optional(),
  notes: z.string().max(500).optional(),
});

export const createReferralSchema = z.object({
  caseRecordId: z.string().uuid(),
  fromHospitalId: z.string().uuid(),
  toHospitalId: z.string().uuid(),
  doctorId: z.string().uuid().optional().nullable(),
  coordinatorId: z.string().uuid().optional().nullable(),
  reason: z.string().min(5).max(500),
  notes: z.string().max(500).optional(),
});

export const runSimulationSchema = z.object({
  donorProfileId: z.string().uuid().optional().nullable(),
  recipientProfileId: z.string().uuid().optional().nullable(),
  caseRecordId: z.string().uuid().optional().nullable(),
  donorBloodGroup: z.nativeEnum(BloodGroup).optional().nullable(),
  recipientBloodGroup: z.nativeEnum(BloodGroup).optional().nullable(),
  organCategorySlug: z.string().optional().nullable(),
  recordComplete: z.boolean().default(true),
  hospitalVerified: z.boolean().default(false),
});

export const cmsPostSchema = z.object({
  title: z.string().min(3).max(180),
  slug: z.string().min(2).max(180).optional(),
  excerpt: z.string().min(5).max(400),
  content: z.string().min(10),
  postType: z.enum(['ARTICLE', 'NEWS', 'RESOURCE', 'BANNER']).default('ARTICLE'),
  categoryId: z.string().uuid().optional().nullable(),
  seoTitle: z.string().max(160).optional(),
  seoDescription: z.string().max(300).optional(),
  scheduledFor: z.coerce.date().optional().nullable(),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
});

export const cmsPageSchema = z.object({
  slug: z.string().min(2).max(100),
  title: z.string().min(2).max(180),
  subtitle: z.string().max(300).optional(),
  content: z.string().min(5),
  seoTitle: z.string().max(160).optional(),
  seoDescription: z.string().max(300).optional(),
  revisionNotes: z.string().max(300).optional(),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
});

export const faqSchema = z.object({
  question: z.string().min(5).max(300),
  answer: z.string().min(5).max(2000),
  category: z.string().min(2).max(80).default('General'),
  displayOrder: z.coerce.number().int().default(0),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
});

export const campaignSchema = z.object({
  title: z.string().min(3).max(180),
  slug: z.string().min(2).max(180).optional(),
  summary: z.string().min(5).max(400),
  content: z.string().min(10),
  location: z.string().max(150).optional(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
});

export const announcementSchema = z.object({
  title: z.string().min(3).max(180),
  content: z.string().min(5).max(2000),
  targetRole: z.nativeEnum(RoleName).optional().nullable(),
  isGlobal: z.boolean().default(true),
  status: z.enum(['DRAFT', 'PUBLISHED', 'HIDDEN', 'ARCHIVED']).default('PUBLISHED'),
});

export const createNotificationSchema = z.object({
  userId: z.string().uuid().optional().nullable(),
  targetRole: z.nativeEnum(RoleName).optional().nullable(),
  category: z.nativeEnum(NotificationCategory).default(NotificationCategory.ADMINISTRATIVE_MESSAGE),
  title: z.string().min(3).max(180),
  message: z.string().min(3).max(1000),
  actionUrl: z.string().max(300).optional(),
});

export const supportTicketSchema = z.object({
  subject: z.string().min(4).max(180),
  category: z.string().min(2).max(60).default('GENERAL'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  message: z.string().min(5).max(2000),
  contactName: z.string().max(120).optional(),
  contactEmail: z.string().email().optional(),
});

export const supportMessageSchema = z.object({
  message: z.string().min(1).max(2000),
});

export const adminUserUpdateSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  phone: z.string().max(20).optional(),
  status: z.nativeEnum(UserStatus).optional(),
  emailVerified: z.boolean().optional(),
  role: z.nativeEnum(RoleName).optional(),
});

export const organCategorySchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(80).optional(),
  categoryType: z.enum(['ORGAN', 'TISSUE']).default('ORGAN'),
  description: z.string().min(10).max(1500),
  educationalNote: z.string().min(10).max(1500),
  preservationWindow: z.string().max(120).optional(),
  iconName: z.string().max(60).optional(),
  displayOrder: z.coerce.number().int().default(0),
  status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
});

export const updateSettingsSchema = z.object({
  settings: z.array(
    z.object({
      key: z.string().min(2).max(100),
      value: z.string().max(4000),
      group: z.string().max(60).optional(),
      description: z.string().max(300).optional(),
      isPublic: z.boolean().optional(),
    })
  ),
});
