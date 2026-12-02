import { BloodGroup, SimulationOutcome } from '@prisma/client';
import { prisma } from '../config/prisma';

const ABO_COMPATIBILITY: Record<string, string[]> = {
  O_NEG: ['O_NEG', 'O_POS', 'A_NEG', 'A_POS', 'B_NEG', 'B_POS', 'AB_NEG', 'AB_POS'],
  O_POS: ['O_POS', 'A_POS', 'B_POS', 'AB_POS'],
  A_NEG: ['A_NEG', 'A_POS', 'AB_NEG', 'AB_POS'],
  A_POS: ['A_POS', 'AB_POS'],
  B_NEG: ['B_NEG', 'B_POS', 'AB_NEG', 'AB_POS'],
  B_POS: ['B_POS', 'AB_POS'],
  AB_NEG: ['AB_NEG', 'AB_POS'],
  AB_POS: ['AB_POS'],
};

const TISSUE_UNIVERSAL_SLUGS = new Set(['cornea', 'skin', 'bone', 'heart-valves']);

export interface SimulationInput {
  runByUserId?: string;
  donorProfileId?: string | null;
  recipientProfileId?: string | null;
  caseRecordId?: string | null;
  donorBloodGroup?: BloodGroup | null;
  recipientBloodGroup?: BloodGroup | null;
  organCategorySlug?: string | null;
  recordComplete: boolean;
  hospitalVerified: boolean;
}

export async function runCompatibilitySimulation(input: SimulationInput) {
  let donorBg = input.donorBloodGroup ?? null;
  let recipientBg = input.recipientBloodGroup ?? null;
  let organSlug = input.organCategorySlug ?? null;
  let recordComplete = input.recordComplete;
  let hospitalVerified = input.hospitalVerified;

  if (input.donorProfileId) {
    const donor = await prisma.donorProfile.findUnique({ where: { id: input.donorProfileId } });
    if (donor) {
      donorBg = donorBg || donor.bloodGroup;
      hospitalVerified = hospitalVerified && donor.verificationStatus === 'VERIFIED';
    }
  }

  if (input.recipientProfileId) {
    const recipient = await prisma.recipientProfile.findUnique({
      where: { id: input.recipientProfileId },
      include: { organCategory: true },
    });
    if (recipient) {
      recipientBg = recipientBg || recipient.bloodGroup;
      organSlug = organSlug || recipient.organCategory.slug;
      hospitalVerified = hospitalVerified && recipient.verificationStatus === 'VERIFIED';
    }
  }

  let outcome: SimulationOutcome;
  let explanation: string;

  if (!donorBg || !recipientBg || !organSlug || !recordComplete) {
    outcome = SimulationOutcome.INCOMPLETE_INFORMATION;
    explanation =
      'One or more required educational demonstration inputs (donor blood group, recipient blood group, organ/tissue category, or record completeness flag) are missing. Complete records are required before any hospital evaluation.';
  } else if (TISSUE_UNIVERSAL_SLUGS.has(organSlug.toLowerCase())) {
    if (!hospitalVerified) {
      outcome = SimulationOutcome.FURTHER_REVIEW_REQUIRED;
      explanation = `For tissue category "${organSlug}", ABO matching is generally less restrictive in educational literature, however hospital verification is currently pending. Further professional review is required.`;
    } else {
      outcome = SimulationOutcome.EDUCATIONAL_COMPATIBLE;
      explanation = `Educational scenario compatible: Tissue category "${organSlug}" satisfies baseline educational criteria with verified demonstration records. Actual clinical suitability must be determined solely by authorized tissue banks and physicians.`;
    }
  } else {
    const compatibleTargets = ABO_COMPATIBILITY[donorBg] || [];
    const aboMatch = compatibleTargets.includes(recipientBg);

    if (!aboMatch) {
      outcome = SimulationOutcome.EDUCATIONAL_INCOMPATIBLE;
      explanation = `Educational scenario incompatible: Under standard ABO educational rules, donor blood group ${donorBg.replace('_POS', '+').replace('_NEG', '-')} is not ABO-compatible with recipient blood group ${recipientBg.replace('_POS', '+').replace('_NEG', '-')} for ${organSlug}.`;
    } else if (!hospitalVerified) {
      outcome = SimulationOutcome.FURTHER_REVIEW_REQUIRED;
      explanation = `ABO blood group rule check passed (${donorBg.replace('_POS', '+').replace('_NEG', '-')} → ${recipientBg.replace('_POS', '+').replace('_NEG', '-')} for ${organSlug}), but hospital verification is incomplete. Further professional review is required.`;
    } else {
      outcome = SimulationOutcome.EDUCATIONAL_COMPATIBLE;
      explanation = `Educational scenario compatible: Donor blood group ${donorBg.replace('_POS', '+').replace('_NEG', '-')} and recipient blood group ${recipientBg.replace('_POS', '+').replace('_NEG', '-')} satisfy baseline ABO educational rules for ${organSlug} with verified demonstration records.`;
    }
  }

  return prisma.compatibilitySimulation.create({
    data: {
      runByUserId: input.runByUserId ?? null,
      donorProfileId: input.donorProfileId ?? null,
      recipientProfileId: input.recipientProfileId ?? null,
      caseRecordId: input.caseRecordId ?? null,
      donorBloodGroup: donorBg,
      recipientBloodGroup: recipientBg,
      organCategorySlug: organSlug,
      recordComplete,
      hospitalVerified,
      outcome,
      explanation,
      disclaimer:
        'ACADEMIC SIMULATION ONLY: This deterministic rule-based educational demonstration is not a medical recommendation, clinical priority score, or organ allocation decision.',
    },
  });
}
