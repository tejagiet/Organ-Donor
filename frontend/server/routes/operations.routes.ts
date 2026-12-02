import fs from 'fs';
import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { documentUpload } from '../middleware/upload.middleware';
import { validateBody } from '../middleware/validate.middleware';
import {
  createAppointment,
  createCaseRecord,
  getCaseById,
  listCases,
  updateCaseStatus,
} from '../services/case.service';
import { runCompatibilitySimulation } from '../services/simulation.service';
import { AppError, sendSuccess } from '../utils/apiResponse';
import { generateReferenceCode, sanitizeText } from '../utils/sanitize';
import {
  createAppointmentSchema,
  createCaseSchema,
  createReferralSchema,
  runSimulationSchema,
  updateAppointmentSchema,
  updateCaseStatusSchema,
} from '../validators/schemas';

export const caseRouter = Router();

caseRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const data = await listCases(req.user!, req.query as Record<string, string>);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
});

caseRouter.post(
  '/',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN, RoleName.TRANSPLANT_COORDINATOR, RoleName.DOCTOR),
  validateBody(createCaseSchema),
  async (req, res, next) => {
    try {
      const created = await createCaseRecord(req.user!, req.body);
      return sendSuccess(res, created, 'Case record created', 201);
    } catch (err) {
      return next(err);
    }
  }
);

caseRouter.get('/:id', authenticate, async (req, res, next) => {
  try {
    const record = await getCaseById(req.params.id);
    return sendSuccess(res, record);
  } catch (err) {
    return next(err);
  }
});

caseRouter.patch(
  '/:id/status',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN, RoleName.DOCTOR, RoleName.TRANSPLANT_COORDINATOR),
  validateBody(updateCaseStatusSchema),
  async (req, res, next) => {
    try {
      const updated = await updateCaseStatus(req.params.id, req.user!, req.body);
      return sendSuccess(res, updated, 'Case status updated');
    } catch (err) {
      return next(err);
    }
  }
);

export const appointmentRouter = Router();

appointmentRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const where: any = { deletedAt: null };
    if (req.user!.roles.includes(RoleName.ORGAN_DONOR) && !req.user!.roles.includes(RoleName.SUPER_ADMIN)) {
      if (!req.user!.donorProfileId) return sendSuccess(res, []);
      where.donorProfileId = req.user!.donorProfileId;
    } else if (req.user!.roles.includes(RoleName.ORGAN_RECIPIENT) && !req.user!.roles.includes(RoleName.SUPER_ADMIN)) {
      if (!req.user!.recipientProfileId) return sendSuccess(res, []);
      where.recipientProfileId = req.user!.recipientProfileId;
    } else if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && req.user!.hospitalId) {
      where.hospitalId = req.user!.hospitalId;
    }

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        hospital: { select: { id: true, name: true } },
        donorProfile: { select: { id: true, fullName: true, donorCode: true } },
        recipientProfile: { select: { id: true, fullName: true, caseReferenceNumber: true } },
        doctor: { include: { user: { select: { fullName: true } } } },
        coordinator: { include: { user: { select: { fullName: true } } } },
      },
      orderBy: { scheduledAt: 'asc' },
    });
    return sendSuccess(res, appointments);
  } catch (err) {
    return next(err);
  }
});

appointmentRouter.post(
  '/',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN, RoleName.DOCTOR, RoleName.TRANSPLANT_COORDINATOR),
  validateBody(createAppointmentSchema),
  async (req, res, next) => {
    try {
      const created = await createAppointment(req.user!, req.body);
      return sendSuccess(res, created, 'Appointment scheduled', 201);
    } catch (err) {
      return next(err);
    }
  }
);

appointmentRouter.patch(
  '/:id',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN, RoleName.DOCTOR, RoleName.TRANSPLANT_COORDINATOR),
  validateBody(updateAppointmentSchema),
  async (req, res, next) => {
    try {
      const updated = await prisma.appointment.update({
        where: { id: req.params.id },
        data: {
          ...(req.body.status ? { status: req.body.status } : {}),
          ...(req.body.scheduledAt ? { scheduledAt: new Date(req.body.scheduledAt) } : {}),
          ...(req.body.location !== undefined ? { location: req.body.location } : {}),
          ...(req.body.notes !== undefined ? { notes: req.body.notes } : {}),
        },
      });
      return sendSuccess(res, updated, 'Appointment updated');
    } catch (err) {
      return next(err);
    }
  }
);

appointmentRouter.delete(
  '/:id',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN),
  async (req, res, next) => {
    try {
      await prisma.appointment.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), status: 'CANCELLED' } });
      return sendSuccess(res, null, 'Appointment cancelled');
    } catch (err) {
      return next(err);
    }
  }
);

export const referralRouter = Router();

referralRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const where: any = { deletedAt: null };
    if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && req.user!.hospitalId) {
      where.OR = [{ fromHospitalId: req.user!.hospitalId }, { toHospitalId: req.user!.hospitalId }];
    }
    const items = await prisma.referral.findMany({
      where,
      include: {
        caseRecord: { select: { id: true, caseNumber: true, title: true } },
        fromHospital: { select: { id: true, name: true } },
        toHospital: { select: { id: true, name: true } },
        doctor: { include: { user: { select: { fullName: true } } } },
        coordinator: { include: { user: { select: { fullName: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
});

referralRouter.post(
  '/',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN, RoleName.DOCTOR, RoleName.TRANSPLANT_COORDINATOR),
  validateBody(createReferralSchema),
  async (req, res, next) => {
    try {
      const referral = await prisma.referral.create({
        data: {
          referralCode: generateReferenceCode('REF'),
          ...req.body,
          reason: sanitizeText(req.body.reason),
          notes: req.body.notes ? sanitizeText(req.body.notes) : null,
        },
        include: {
          fromHospital: { select: { id: true, name: true } },
          toHospital: { select: { id: true, name: true } },
        },
      });
      return sendSuccess(res, referral, 'Referral created', 201);
    } catch (err) {
      return next(err);
    }
  }
);

referralRouter.patch(
  '/:id',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN, RoleName.TRANSPLANT_COORDINATOR),
  async (req, res, next) => {
    try {
      const updated = await prisma.referral.update({
        where: { id: req.params.id },
        data: {
          ...(req.body.status ? { status: req.body.status } : {}),
          ...(req.body.notes !== undefined ? { notes: req.body.notes } : {}),
        },
      });
      return sendSuccess(res, updated, 'Referral updated');
    } catch (err) {
      return next(err);
    }
  }
);

export const simulationRouter = Router();

simulationRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const where: any = {};
    if (!req.user!.roles.includes(RoleName.SUPER_ADMIN)) {
      where.runByUserId = req.user!.id;
    }
    const items = await prisma.compatibilitySimulation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
});

simulationRouter.post('/', authenticate, validateBody(runSimulationSchema), async (req, res, next) => {
  try {
    const result = await runCompatibilitySimulation({
      ...req.body,
      runByUserId: req.user!.id,
    });
    return sendSuccess(res, result, 'Educational compatibility simulation completed', 201);
  } catch (err) {
    return next(err);
  }
});

export const documentRouter = Router();

documentRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const where: any = { deletedAt: null };
    if (req.query.caseRecordId) where.caseRecordId = req.query.caseRecordId as string;
    if (req.user!.roles.includes(RoleName.ORGAN_RECIPIENT) && !req.user!.roles.includes(RoleName.SUPER_ADMIN)) {
      where.caseRecord = { recipientProfileId: req.user!.recipientProfileId || 'none' };
    } else if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && req.user!.hospitalId) {
      where.caseRecord = { hospitalId: req.user!.hospitalId };
    }

    const docs = await prisma.caseDocument.findMany({
      where,
      include: { caseRecord: { select: { id: true, caseNumber: true, title: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, docs);
  } catch (err) {
    return next(err);
  }
});

documentRouter.post('/', authenticate, documentUpload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) throw new AppError('Document file is required', 400, 'FILE_REQUIRED');
    const { caseRecordId, title, documentType } = req.body;
    if (!caseRecordId || !title) {
      fs.unlinkSync(req.file.path);
      throw new AppError('caseRecordId and title are required', 400, 'VALIDATION_ERROR');
    }

    const created = await prisma.caseDocument.create({
      data: {
        caseRecordId,
        uploadedById: req.user!.id,
        title: sanitizeText(title),
        documentType: sanitizeText(documentType || 'SYNTHETIC_DEMO_DOCUMENT'),
        fileName: req.file.originalname,
        filePath: req.file.path,
        mimeType: req.file.mimetype,
        fileSizeBytes: req.file.size,
      },
    });
    return sendSuccess(res, created, 'Synthetic document uploaded', 201);
  } catch (err) {
    return next(err);
  }
});

documentRouter.patch(
  '/:id/verify',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN, RoleName.TRANSPLANT_COORDINATOR, RoleName.DOCTOR),
  async (req, res, next) => {
    try {
      const updated = await prisma.caseDocument.update({
        where: { id: req.params.id },
        data: { verificationStatus: req.body.verificationStatus || 'VERIFIED' },
      });
      return sendSuccess(res, updated, 'Document verification updated');
    } catch (err) {
      return next(err);
    }
  }
);

documentRouter.get('/:id/download', authenticate, async (req, res, next) => {
  try {
    const doc = await prisma.caseDocument.findUnique({ where: { id: req.params.id } });
    if (!doc || !fs.existsSync(doc.filePath)) {
      throw new AppError('Document file not found on disk', 404, 'FILE_NOT_FOUND');
    }
    return res.download(doc.filePath, doc.fileName);
  } catch (err) {
    return next(err);
  }
});
