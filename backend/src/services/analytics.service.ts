import { prisma } from '../config/prisma';
import { escapeCsvCell } from '../utils/sanitize';
import { generateTableReportPdf } from '../utils/pdfGenerator';

export interface AnalyticsFilter {
  startDate?: string;
  endDate?: string;
  hospitalId?: string;
  state?: string;
  district?: string;
  organCategoryId?: string;
  verificationStatus?: string;
}

export async function getPublicStats() {
  const [donorsCount, recipientsCount, verifiedHospitalsCount, activeCampaignsCount, completedCasesCount] =
    await Promise.all([
      prisma.donorProfile.count({ where: { deletedAt: null } }),
      prisma.recipientProfile.count({ where: { deletedAt: null } }),
      prisma.hospital.count({ where: { verificationStatus: 'VERIFIED', deletedAt: null } }),
      prisma.awarenessCampaign.count({ where: { status: 'PUBLISHED', deletedAt: null } }),
      prisma.caseRecord.count({ where: { status: 'COMPLETED', deletedAt: null } }),
    ]);

  return {
    donorsCount,
    recipientsCount,
    verifiedHospitalsCount,
    activeCampaignsCount,
    completedCasesCount,
    disclaimer: 'Demonstration statistics generated from synthetic academic records.',
  };
}

export async function getAnalyticsOverview(filter: AnalyticsFilter) {
  const dateFilter: any = {};
  if (filter.startDate) dateFilter.gte = new Date(filter.startDate);
  if (filter.endDate) dateFilter.lte = new Date(filter.endDate);

  const donorWhere: any = { deletedAt: null };
  const recipientWhere: any = { deletedAt: null };
  const caseWhere: any = { deletedAt: null };

  if (Object.keys(dateFilter).length > 0) {
    donorWhere.createdAt = dateFilter;
    recipientWhere.createdAt = dateFilter;
    caseWhere.createdAt = dateFilter;
  }
  if (filter.hospitalId) {
    donorWhere.preferredHospitalId = filter.hospitalId;
    recipientWhere.hospitalId = filter.hospitalId;
    caseWhere.hospitalId = filter.hospitalId;
  }
  if (filter.state) {
    donorWhere.state = { contains: filter.state, mode: 'insensitive' };
    recipientWhere.state = { contains: filter.state, mode: 'insensitive' };
  }
  if (filter.district) {
    donorWhere.district = { contains: filter.district, mode: 'insensitive' };
    recipientWhere.district = { contains: filter.district, mode: 'insensitive' };
  }
  if (filter.verificationStatus) {
    donorWhere.verificationStatus = filter.verificationStatus;
    recipientWhere.verificationStatus = filter.verificationStatus;
  }
  if (filter.organCategoryId) {
    recipientWhere.organCategoryId = filter.organCategoryId;
    caseWhere.organCategoryId = filter.organCategoryId;
  }

  const [
    totalDonors,
    totalRecipients,
    totalHospitals,
    verifiedHospitals,
    totalDoctors,
    totalCoordinators,
    pendingDonorVerifications,
    pendingRecipientVerifications,
    activeCases,
    completedCases,
    totalSupportRequests,
    donors,
    recipients,
    hospitals,
    cases,
    appointments,
    organPreferences,
    loginLogsCount,
  ] = await Promise.all([
    prisma.donorProfile.count({ where: donorWhere }),
    prisma.recipientProfile.count({ where: recipientWhere }),
    prisma.hospital.count({ where: { deletedAt: null } }),
    prisma.hospital.count({ where: { verificationStatus: 'VERIFIED', deletedAt: null } }),
    prisma.doctor.count({ where: { deletedAt: null } }),
    prisma.coordinator.count({ where: { deletedAt: null } }),
    prisma.donorProfile.count({ where: { ...donorWhere, verificationStatus: 'PENDING' } }),
    prisma.recipientProfile.count({ where: { ...recipientWhere, verificationStatus: 'PENDING' } }),
    prisma.caseRecord.count({ where: { ...caseWhere, status: { notIn: ['COMPLETED', 'CANCELLED'] } } }),
    prisma.caseRecord.count({ where: { ...caseWhere, status: 'COMPLETED' } }),
    prisma.supportTicket.count({ where: { deletedAt: null } }),
    prisma.donorProfile.findMany({
      where: donorWhere,
      select: { bloodGroup: true, verificationStatus: true, state: true, district: true, createdAt: true },
    }),
    prisma.recipientProfile.findMany({
      where: recipientWhere,
      select: { bloodGroup: true, verificationStatus: true, state: true, district: true, createdAt: true },
    }),
    prisma.hospital.findMany({
      where: { deletedAt: null },
      select: { verificationStatus: true, createdAt: true },
    }),
    prisma.caseRecord.findMany({
      where: caseWhere,
      select: { status: true, createdAt: true },
    }),
    prisma.appointment.findMany({
      where: { deletedAt: null },
      select: { status: true, scheduledAt: true },
    }),
    prisma.donorPreference.findMany({
      where: { status: 'ACTIVE' },
      include: { organCategory: { select: { name: true } } },
    }),
    prisma.loginLog.groupBy({
      by: ['success'],
      _count: { id: true },
    }),
  ]);

  // Monthly registrations series (last 6-12 months present in DB)
  const monthlyMap = new Map<string, { month: string; donors: number; recipients: number; hospitals: number }>();
  const addMonth = (date: Date, field: 'donors' | 'recipients' | 'hospitals') => {
    const key = date.toISOString().slice(0, 7);
    if (!monthlyMap.has(key)) monthlyMap.set(key, { month: key, donors: 0, recipients: 0, hospitals: 0 });
    monthlyMap.get(key)![field] += 1;
  };
  donors.forEach((d) => addMonth(d.createdAt, 'donors'));
  recipients.forEach((r) => addMonth(r.createdAt, 'recipients'));
  hospitals.forEach((h) => addMonth(h.createdAt, 'hospitals'));
  const monthlyTrends = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));

  // Blood group distribution
  const bgMap = new Map<string, { bloodGroup: string; donors: number; recipients: number }>();
  const fmtBg = (bg: string) => bg.replace('_POS', '+').replace('_NEG', '-');
  donors.forEach((d) => {
    const k = fmtBg(d.bloodGroup);
    if (!bgMap.has(k)) bgMap.set(k, { bloodGroup: k, donors: 0, recipients: 0 });
    bgMap.get(k)!.donors += 1;
  });
  recipients.forEach((r) => {
    const k = fmtBg(r.bloodGroup);
    if (!bgMap.has(k)) bgMap.set(k, { bloodGroup: k, donors: 0, recipients: 0 });
    bgMap.get(k)!.recipients += 1;
  });

  // Organ preference distribution
  const organMap = new Map<string, number>();
  organPreferences.forEach((p) => {
    const name = p.organCategory.name;
    organMap.set(name, (organMap.get(name) || 0) + 1);
  });

  // Verification stats
  const verificationMap = new Map<string, number>();
  donors.forEach((d) => verificationMap.set(d.verificationStatus, (verificationMap.get(d.verificationStatus) || 0) + 1));

  // Case status distribution
  const caseStatusMap = new Map<string, number>();
  cases.forEach((c) => caseStatusMap.set(c.status, (caseStatusMap.get(c.status) || 0) + 1));

  // District distribution
  const districtMap = new Map<string, number>();
  donors.forEach((d) => districtMap.set(d.district, (districtMap.get(d.district) || 0) + 1));
  recipients.forEach((r) => districtMap.set(r.district, (districtMap.get(r.district) || 0) + 1));

  // Appointment stats
  const appointmentMap = new Map<string, number>();
  appointments.forEach((a) => appointmentMap.set(a.status, (appointmentMap.get(a.status) || 0) + 1));

  return {
    summary: {
      totalDonors,
      totalRecipients,
      totalHospitals,
      verifiedHospitals,
      totalDoctors,
      totalCoordinators,
      pendingVerifications: pendingDonorVerifications + pendingRecipientVerifications,
      activeCases,
      completedCases,
      totalSupportRequests,
    },
    charts: {
      monthlyTrends,
      bloodGroupDistribution: Array.from(bgMap.values()),
      organPreferenceDistribution: Array.from(organMap.entries()).map(([name, count]) => ({ name, count })),
      verificationStats: Array.from(verificationMap.entries()).map(([status, count]) => ({ status, count })),
      caseStatusDistribution: Array.from(caseStatusMap.entries()).map(([status, count]) => ({ status, count })),
      districtRegistrations: Array.from(districtMap.entries())
        .map(([district, count]) => ({ district, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      appointmentStats: Array.from(appointmentMap.entries()).map(([status, count]) => ({ status, count })),
      userActivityStats: loginLogsCount.map((l) => ({
        label: l.success ? 'Successful Logins' : 'Failed Logins',
        count: l._count.id,
      })),
    },
  };
}

export async function exportReport(
  userId: string,
  reportType: string,
  format: 'CSV' | 'PDF',
  filter: AnalyticsFilter
) {
  let headers: string[] = [];
  let rows: (string | number)[][] = [];
  let title = 'LifeBridge Summary Report';

  if (reportType === 'donors') {
    title = 'Donor Demonstration Registry Report';
    const donors = await prisma.donorProfile.findMany({
      where: {
        deletedAt: null,
        ...(filter.hospitalId ? { preferredHospitalId: filter.hospitalId } : {}),
        ...(filter.verificationStatus ? { verificationStatus: filter.verificationStatus as any } : {}),
      },
      include: { preferredHospital: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    headers = ['Donor Code', 'Full Name', 'Blood Group', 'State', 'District', 'Hospital', 'Verification', 'Consent'];
    rows = donors.map((d) => [
      d.donorCode,
      d.fullName,
      d.bloodGroup,
      d.state,
      d.district,
      d.preferredHospital?.name || 'Unassigned',
      d.verificationStatus,
      d.consentStatus,
    ]);
  } else if (reportType === 'recipients') {
    title = 'Recipient Demonstration Cases Report';
    const recipients = await prisma.recipientProfile.findMany({
      where: {
        deletedAt: null,
        ...(filter.hospitalId ? { hospitalId: filter.hospitalId } : {}),
      },
      include: { organCategory: true, hospital: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    headers = ['Recipient ID', 'Case Ref', 'Name', 'Blood Group', 'Organ', 'Hospital', 'Verification'];
    rows = recipients.map((r) => [
      r.recipientCode,
      r.caseReferenceNumber,
      r.fullName,
      r.bloodGroup,
      r.organCategory.name,
      r.hospital?.name || 'Unassigned',
      r.verificationStatus,
    ]);
  } else {
    title = 'Hospital & Case Coordination Summary';
    const cases = await prisma.caseRecord.findMany({
      where: { deletedAt: null, ...(filter.hospitalId ? { hospitalId: filter.hospitalId } : {}) },
      include: { hospital: { select: { name: true } }, organCategory: true },
      orderBy: { createdAt: 'desc' },
    });
    headers = ['Case Number', 'Title', 'Organ/Tissue', 'Hospital', 'Status', 'Review Status'];
    rows = cases.map((c) => [
      c.caseNumber,
      c.title,
      c.organCategory.name,
      c.hospital.name,
      c.status,
      c.reviewStatus,
    ]);
  }

  const fileName = `lifebridge_${reportType}_${Date.now()}.${format.toLowerCase()}`;
  await prisma.generatedReport.create({
    data: {
      generatedById: userId,
      reportType,
      format,
      filtersJson: JSON.stringify(filter),
      fileName,
    },
  });

  if (format === 'CSV') {
    const csvLines = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))];
    return {
      fileName,
      mimeType: 'text/csv',
      buffer: Buffer.from(csvLines.join('\n'), 'utf-8'),
    };
  }

  const dateRangeLabel =
    filter.startDate || filter.endDate
      ? `${filter.startDate || 'Beginning'} to ${filter.endDate || 'Present'}`
      : 'All Academic Demonstration Records';

  const buffer = await generateTableReportPdf({
    title,
    subtitle: `${title} (${rows.length} records)`,
    dateRangeLabel,
    headers,
    rows,
  });

  return { fileName, mimeType: 'application/pdf', buffer };
}
