import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, optionalAuthenticate, requireRole } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import {
  approveOrSuspendHospital,
  getHospitalById,
  getHospitalDashboardStats,
  listHospitals,
  registerHospital,
} from '../services/hospital.service';
import { AppError, sendSuccess } from '../utils/apiResponse';
import { sanitizeText } from '../utils/sanitize';
import { createHospitalSchema, updateHospitalSchema } from '../validators/schemas';

const router = Router();

router.get('/', optionalAuthenticate, async (req, res, next) => {
  try {
    const publicOnly = req.query.publicOnly === 'true';
    const hospitals = await listHospitals(req.user, {
      search: req.query.search as string,
      state: req.query.state as string,
      status: req.query.status as string,
      publicOnly,
    });
    return sendSuccess(res, hospitals);
  } catch (err) {
    return next(err);
  }
});

router.post('/', optionalAuthenticate, validateBody(createHospitalSchema), async (req, res, next) => {
  try {
    const hospital = await registerHospital(req.user?.id, req.body);
    return sendSuccess(res, hospital, 'Hospital registered and pending administrator verification', 201);
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', optionalAuthenticate, async (req, res, next) => {
  try {
    const hospital = await getHospitalById(req.params.id);
    if (!req.user && hospital.verificationStatus !== 'VERIFIED') {
      throw new AppError('Hospital not publicly visible until verified', 403, 'FORBIDDEN');
    }
    return sendSuccess(res, hospital);
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/:id',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN),
  validateBody(updateHospitalSchema),
  async (req, res, next) => {
    try {
      if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && req.user!.hospitalId !== req.params.id) {
        throw new AppError('Unauthorized to modify another hospital', 403, 'FORBIDDEN');
      }
      const updated = await prisma.hospital.update({
        where: { id: req.params.id },
        data: {
          ...(req.body.name ? { name: sanitizeText(req.body.name) } : {}),
          ...(req.body.hospitalType ? { hospitalType: sanitizeText(req.body.hospitalType) } : {}),
          ...(req.body.contactNumber ? { contactNumber: sanitizeText(req.body.contactNumber) } : {}),
          ...(req.body.state ? { state: sanitizeText(req.body.state) } : {}),
          ...(req.body.district ? { district: sanitizeText(req.body.district) } : {}),
          ...(req.body.address ? { address: sanitizeText(req.body.address) } : {}),
          ...(req.body.authorizedCoordinator !== undefined
            ? { authorizedCoordinator: req.body.authorizedCoordinator ? sanitizeText(req.body.authorizedCoordinator) : null }
            : {}),
        },
      });
      return sendSuccess(res, updated, 'Hospital updated');
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:id/approve',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const updated = await approveOrSuspendHospital(req.params.id, req.user!.id, 'APPROVE', req.body?.remarks);
      return sendSuccess(res, updated, 'Hospital verified and approved');
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:id/suspend',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const updated = await approveOrSuspendHospital(req.params.id, req.user!.id, 'SUSPEND', req.body?.remarks);
      return sendSuccess(res, updated, 'Hospital suspended');
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  '/:id/dashboard',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN, RoleName.DOCTOR, RoleName.TRANSPLANT_COORDINATOR),
  async (req, res, next) => {
    try {
      if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && req.user!.hospitalId !== req.params.id) {
        throw new AppError('Unauthorized to view another hospital dashboard', 403, 'FORBIDDEN');
      }
      const stats = await getHospitalDashboardStats(req.params.id);
      return sendSuccess(res, stats);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:id/departments',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN),
  async (req, res, next) => {
    try {
      if (!req.user!.roles.includes(RoleName.SUPER_ADMIN) && req.user!.hospitalId !== req.params.id) {
        throw new AppError('Forbidden', 403, 'FORBIDDEN');
      }
      const dept = await prisma.hospitalDepartment.create({
        data: {
          hospitalId: req.params.id,
          name: sanitizeText(req.body.name),
          headName: req.body.headName ? sanitizeText(req.body.headName) : null,
          contactExt: req.body.contactExt ? sanitizeText(req.body.contactExt) : null,
          description: req.body.description ? sanitizeText(req.body.description) : null,
        },
      });
      return sendSuccess(res, dept, 'Department added', 201);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
