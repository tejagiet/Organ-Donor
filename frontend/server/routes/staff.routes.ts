import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, optionalAuthenticate, requireRole } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { createCoordinatorForHospital, createDoctorForHospital } from '../services/hospital.service';
import { AppError, sendSuccess } from '../utils/apiResponse';
import { sanitizeText } from '../utils/sanitize';
import { createCoordinatorSchema, createDoctorSchema, organCategorySchema } from '../validators/schemas';

export const doctorRouter = Router();

doctorRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const where: any = { deletedAt: null };
    if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && req.user!.hospitalId) {
      where.hospitalId = req.user!.hospitalId;
    } else if (req.query.hospitalId) {
      where.hospitalId = req.query.hospitalId as string;
    }

    const doctors = await prisma.doctor.findMany({
      where,
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true, status: true } },
        hospital: { select: { id: true, name: true, state: true, district: true } },
        _count: { select: { caseRecords: true, appointments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, doctors);
  } catch (err) {
    return next(err);
  }
});

doctorRouter.post(
  '/',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN),
  validateBody(createDoctorSchema),
  async (req, res, next) => {
    try {
      const doctor = await createDoctorForHospital(req.user!, req.body);
      return sendSuccess(res, doctor, 'Doctor created successfully', 201);
    } catch (err) {
      return next(err);
    }
  }
);

doctorRouter.patch(
  '/:id',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN),
  async (req, res, next) => {
    try {
      const existing = await prisma.doctor.findUnique({ where: { id: req.params.id } });
      if (!existing) throw new AppError('Doctor not found', 404, 'NOT_FOUND');
      if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && existing.hospitalId !== req.user!.hospitalId) {
        throw new AppError('Forbidden', 403, 'FORBIDDEN');
      }
      const updated = await prisma.doctor.update({
        where: { id: req.params.id },
        data: {
          ...(req.body.specialization ? { specialization: sanitizeText(req.body.specialization) } : {}),
          ...(req.body.department ? { department: sanitizeText(req.body.department) } : {}),
          ...(req.body.qualification !== undefined ? { qualification: req.body.qualification } : {}),
          ...(req.body.status ? { status: req.body.status } : {}),
        },
      });
      return sendSuccess(res, updated, 'Doctor updated');
    } catch (err) {
      return next(err);
    }
  }
);

doctorRouter.delete(
  '/:id',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN),
  async (req, res, next) => {
    try {
      const existing = await prisma.doctor.findUnique({ where: { id: req.params.id } });
      if (!existing) throw new AppError('Doctor not found', 404, 'NOT_FOUND');
      if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && existing.hospitalId !== req.user!.hospitalId) {
        throw new AppError('Forbidden', 403, 'FORBIDDEN');
      }
      await prisma.doctor.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), status: 'ARCHIVED' } });
      return sendSuccess(res, null, 'Doctor archived');
    } catch (err) {
      return next(err);
    }
  }
);

export const coordinatorRouter = Router();

coordinatorRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const where: any = { deletedAt: null };
    if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && req.user!.hospitalId) {
      where.hospitalId = req.user!.hospitalId;
    } else if (req.query.hospitalId) {
      where.hospitalId = req.query.hospitalId as string;
    }

    const coordinators = await prisma.coordinator.findMany({
      where,
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true, status: true } },
        hospital: { select: { id: true, name: true, state: true, district: true } },
        _count: { select: { caseRecords: true, appointments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, coordinators);
  } catch (err) {
    return next(err);
  }
});

coordinatorRouter.post(
  '/',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN),
  validateBody(createCoordinatorSchema),
  async (req, res, next) => {
    try {
      const coordinator = await createCoordinatorForHospital(req.user!, req.body);
      return sendSuccess(res, coordinator, 'Coordinator created successfully', 201);
    } catch (err) {
      return next(err);
    }
  }
);

coordinatorRouter.patch(
  '/:id',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN),
  async (req, res, next) => {
    try {
      const existing = await prisma.coordinator.findUnique({ where: { id: req.params.id } });
      if (!existing) throw new AppError('Coordinator not found', 404, 'NOT_FOUND');
      if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && existing.hospitalId !== req.user!.hospitalId) {
        throw new AppError('Forbidden', 403, 'FORBIDDEN');
      }
      const updated = await prisma.coordinator.update({
        where: { id: req.params.id },
        data: {
          ...(req.body.department ? { department: sanitizeText(req.body.department) } : {}),
          ...(req.body.shiftInfo !== undefined ? { shiftInfo: req.body.shiftInfo } : {}),
          ...(req.body.availability ? { availability: req.body.availability } : {}),
          ...(req.body.status ? { status: req.body.status } : {}),
        },
      });
      return sendSuccess(res, updated, 'Coordinator updated');
    } catch (err) {
      return next(err);
    }
  }
);

coordinatorRouter.delete(
  '/:id',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN),
  async (req, res, next) => {
    try {
      const existing = await prisma.coordinator.findUnique({ where: { id: req.params.id } });
      if (!existing) throw new AppError('Coordinator not found', 404, 'NOT_FOUND');
      if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && existing.hospitalId !== req.user!.hospitalId) {
        throw new AppError('Forbidden', 403, 'FORBIDDEN');
      }
      await prisma.coordinator.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), status: 'ARCHIVED' } });
      return sendSuccess(res, null, 'Coordinator archived');
    } catch (err) {
      return next(err);
    }
  }
);

export const organCategoryRouter = Router();

organCategoryRouter.get('/', optionalAuthenticate, async (_req, res, next) => {
  try {
    const items = await prisma.organCategory.findMany({
      where: { deletedAt: null },
      orderBy: { displayOrder: 'asc' },
    });
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
});

organCategoryRouter.post(
  '/',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN),
  validateBody(organCategorySchema),
  async (req, res, next) => {
    try {
      const slug =
        req.body.slug ||
        req.body.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      const created = await prisma.organCategory.create({
        data: {
          ...req.body,
          slug,
          name: sanitizeText(req.body.name),
          description: sanitizeText(req.body.description),
          educationalNote: sanitizeText(req.body.educationalNote),
        },
      });
      return sendSuccess(res, created, 'Organ category created', 201);
    } catch (err) {
      return next(err);
    }
  }
);

organCategoryRouter.patch(
  '/:id',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const updated = await prisma.organCategory.update({
        where: { id: req.params.id },
        data: {
          ...(req.body.name ? { name: sanitizeText(req.body.name) } : {}),
          ...(req.body.categoryType ? { categoryType: req.body.categoryType } : {}),
          ...(req.body.description ? { description: sanitizeText(req.body.description) } : {}),
          ...(req.body.educationalNote ? { educationalNote: sanitizeText(req.body.educationalNote) } : {}),
          ...(req.body.preservationWindow !== undefined ? { preservationWindow: req.body.preservationWindow } : {}),
          ...(req.body.status ? { status: req.body.status } : {}),
        },
      });
      return sendSuccess(res, updated, 'Organ category updated');
    } catch (err) {
      return next(err);
    }
  }
);

organCategoryRouter.delete(
  '/:id',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      await prisma.organCategory.update({
        where: { id: req.params.id },
        data: { deletedAt: new Date(), status: 'ARCHIVED' },
      });
      return sendSuccess(res, null, 'Organ category archived');
    } catch (err) {
      return next(err);
    }
  }
);
