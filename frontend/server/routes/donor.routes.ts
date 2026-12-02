import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import {
  assertDonorAccess,
  createDonorProfile,
  getDonorById,
  listDonors,
  updateDonorProfile,
  verifyDonorProfile,
  withdrawDonorProfile,
} from '../services/donor.service';
import { sendSuccess } from '../utils/apiResponse';
import { generateDonorCardPdf } from '../utils/pdfGenerator';
import {
  createDonorSchema,
  updateDonorSchema,
  verifyEntitySchema,
  withdrawDonorSchema,
} from '../validators/schemas';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRole(
    RoleName.SUPER_ADMIN,
    RoleName.ORGAN_DONOR,
    RoleName.HOSPITAL_ADMIN,
    RoleName.TRANSPLANT_COORDINATOR,
    RoleName.DOCTOR
  ),
  async (req, res, next) => {
    try {
      const data = await listDonors(req.user!, req.query as Record<string, string>);
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/',
  authenticate,
  requireRole(RoleName.ORGAN_DONOR, RoleName.SUPER_ADMIN),
  validateBody(createDonorSchema),
  async (req, res, next) => {
    try {
      const donor = await createDonorProfile(req.user!.id, req.body);
      return sendSuccess(res, donor, 'Donor demonstration profile created', 201);
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const donor = await getDonorById(req.params.id);
    assertDonorAccess(req.user!, donor);
    return sendSuccess(res, donor);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', authenticate, validateBody(updateDonorSchema), async (req, res, next) => {
  try {
    const updated = await updateDonorProfile(req.params.id, req.user!, req.body);
    return sendSuccess(res, updated, 'Donor profile updated');
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/:id/verify',
  authenticate,
  requireRole(RoleName.SUPER_ADMIN, RoleName.HOSPITAL_ADMIN, RoleName.TRANSPLANT_COORDINATOR),
  validateBody(verifyEntitySchema),
  async (req, res, next) => {
    try {
      const updated = await verifyDonorProfile(req.params.id, req.user!, req.body);
      return sendSuccess(res, updated, 'Donor verification updated');
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:id/withdraw',
  authenticate,
  requireRole(RoleName.ORGAN_DONOR, RoleName.SUPER_ADMIN),
  validateBody(withdrawDonorSchema),
  async (req, res, next) => {
    try {
      const updated = await withdrawDonorProfile(req.params.id, req.user!, req.body.reason);
      return sendSuccess(res, updated, 'Donor registration withdrawn');
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:id/card', authenticate, async (req, res, next) => {
  try {
    const donor = await getDonorById(req.params.id);
    assertDonorAccess(req.user!, donor);
    const pdfBuffer = await generateDonorCardPdf({
      donorName: donor.fullName,
      donorCode: donor.donorCode,
      registrationDate: donor.registrationDate,
      preferences: donor.preferences.map((p) => p.organCategory.name),
      verificationStatus: donor.verificationStatus,
      consentStatus: donor.consentStatus,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="LifeBridge_Card_${donor.donorCode}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
});

export default router;
