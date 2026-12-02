import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import {
  assertRecipientAccess,
  cancelRecipientRequest,
  createRecipientProfile,
  createRecipientRequest,
  getRecipientById,
  listRecipients,
  updateRecipientProfile,
  verifyRecipientProfile,
} from '../services/recipient.service';
import { sendSuccess } from '../utils/apiResponse';
import { generateTableReportPdf } from '../utils/pdfGenerator';
import {
  createRecipientRequestSchema,
  createRecipientSchema,
  updateRecipientSchema,
  verifyEntitySchema,
} from '../validators/schemas';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRole(
    RoleName.SUPER_ADMIN,
    RoleName.ORGAN_RECIPIENT,
    RoleName.HOSPITAL_ADMIN,
    RoleName.DOCTOR,
    RoleName.TRANSPLANT_COORDINATOR
  ),
  async (req, res, next) => {
    try {
      const data = await listRecipients(req.user!, req.query as Record<string, string>);
      return sendSuccess(res, data);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/',
  authenticate,
  requireRole(RoleName.ORGAN_RECIPIENT, RoleName.SUPER_ADMIN),
  validateBody(createRecipientSchema),
  async (req, res, next) => {
    try {
      const recipient = await createRecipientProfile(req.user!.id, req.body);
      return sendSuccess(res, recipient, 'Recipient demonstration case registered', 201);
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const recipient = await getRecipientById(req.params.id);
    assertRecipientAccess(req.user!, recipient);
    return sendSuccess(res, recipient);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', authenticate, validateBody(updateRecipientSchema), async (req, res, next) => {
  try {
    const updated = await updateRecipientProfile(req.params.id, req.user!, req.body);
    return sendSuccess(res, updated, 'Recipient profile updated');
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
      const updated = await verifyRecipientProfile(req.params.id, req.user!, req.body);
      return sendSuccess(res, updated, 'Recipient verification updated');
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:id/status', authenticate, async (req, res, next) => {
  try {
    const recipient = await getRecipientById(req.params.id);
    assertRecipientAccess(req.user!, recipient);
    return sendSuccess(res, {
      recipientCode: recipient.recipientCode,
      caseReferenceNumber: recipient.caseReferenceNumber,
      verificationStatus: recipient.verificationStatus,
      hospital: recipient.hospital,
      assignedDoctor: recipient.assignedDoctor,
      assignedCoordinator: recipient.assignedCoordinator,
      caseRecords: recipient.caseRecords,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id/summary-pdf', authenticate, async (req, res, next) => {
  try {
    const recipient = await getRecipientById(req.params.id);
    assertRecipientAccess(req.user!, recipient);
    const pdf = await generateTableReportPdf({
      title: `Recipient Demonstration Case Summary – ${recipient.caseReferenceNumber}`,
      subtitle: `${recipient.fullName} (${recipient.recipientCode})`,
      dateRangeLabel: `Registered ${recipient.createdAt.toISOString().split('T')[0]}`,
      headers: ['Field', 'Demonstration Value'],
      rows: [
        ['Case Reference', recipient.caseReferenceNumber],
        ['Recipient ID', recipient.recipientCode],
        ['Blood Group', recipient.bloodGroup],
        ['Organ Category', recipient.organCategory.name],
        ['Hospital', recipient.hospital?.name || 'Pending Assignment'],
        ['Verification Status', recipient.verificationStatus],
        ['Assigned Doctor', recipient.assignedDoctor?.user.fullName || 'Pending'],
        ['Assigned Coordinator', recipient.assignedCoordinator?.user.fullName || 'Pending'],
      ],
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Case_${recipient.caseReferenceNumber}.pdf"`);
    return res.send(pdf);
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/:id/requests',
  authenticate,
  requireRole(RoleName.ORGAN_RECIPIENT, RoleName.SUPER_ADMIN),
  validateBody(createRecipientRequestSchema),
  async (req, res, next) => {
    try {
      const created = await createRecipientRequest(req.params.id, req.user!, req.body);
      return sendSuccess(res, created, 'Assistance demonstration request submitted', 201);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/requests/:requestId/cancel',
  authenticate,
  requireRole(RoleName.ORGAN_RECIPIENT, RoleName.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const updated = await cancelRecipientRequest(req.params.requestId, req.user!);
      return sendSuccess(res, updated, 'Demonstration request cancelled');
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
