import bcrypt from 'bcryptjs';
import {
  BloodGroup,
  CaseStatus,
  ContentStatus,
  NotificationCategory,
  PrismaClient,
  RoleName,
  SimulationOutcome,
  VerificationStatus,
} from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding LifeBridge Academic Demonstration Database...');

  // 1. Roles
  const roleDefs: { name: RoleName; displayName: string; description: string }[] = [
    { name: RoleName.SUPER_ADMIN, displayName: 'Super Administrator', description: 'Full platform governance, CMS, users, and audit oversight' },
    { name: RoleName.ORGAN_DONOR, displayName: 'Organ Donor', description: 'Prospective donor demonstration portal and card downloads' },
    { name: RoleName.ORGAN_RECIPIENT, displayName: 'Organ Recipient', description: 'Synthetic recipient case portal and document tracking' },
    { name: RoleName.HOSPITAL_ADMIN, displayName: 'Hospital Administrator', description: 'Institutional verification, staff, and case oversight' },
    { name: RoleName.TRANSPLANT_COORDINATOR, displayName: 'Transplant Coordinator', description: 'Administrative workflow, referral, and appointment coordination' },
    { name: RoleName.DOCTOR, displayName: 'Doctor', description: 'Case documentation review and demonstration appointments' },
  ];

  const rolesMap = new Map<RoleName, string>();
  for (const r of roleDefs) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { displayName: r.displayName, description: r.description },
      create: r,
    });
    rolesMap.set(r.name, role.id);
  }

  // 2. Permissions
  const permissionsList = [
    { code: 'admin:all', module: 'Admin', description: 'Full administrative access' },
    { code: 'donor:manage', module: 'Donor', description: 'Manage donor demonstration profile' },
    { code: 'recipient:manage', module: 'Recipient', description: 'Manage recipient demonstration case' },
    { code: 'hospital:manage', module: 'Hospital', description: 'Manage hospital verification and staff' },
    { code: 'case:review', module: 'Case', description: 'Review case records and notes' },
    { code: 'case:coordinate', module: 'Coordination', description: 'Coordinate referrals and appointments' },
  ];

  for (const p of permissionsList) {
    await prisma.permission.upsert({
      where: { code: p.code },
      update: p,
      create: p,
    });
  }

  // 3. Organ & Tissue Categories (All 10 required)
  const categoriesData = [
    {
      slug: 'heart',
      name: 'Heart',
      categoryType: 'ORGAN',
      description: 'Vital muscular organ responsible for pumping oxygenated blood throughout the human body.',
      educationalNote: 'In clinical education, heart transplantation is studied for end-stage cardiac failure under strict institutional authorization.',
      preservationWindow: '4–6 hours (educational reference)',
      iconName: 'Heart',
      displayOrder: 1,
    },
    {
      slug: 'kidneys',
      name: 'Kidneys',
      categoryType: 'ORGAN',
      description: 'Paired bean-shaped organs that filter metabolic waste and regulate fluid and electrolyte balance.',
      educationalNote: 'Kidneys are the most frequently discussed organ category in public awareness programs.',
      preservationWindow: '24–36 hours (educational reference)',
      iconName: 'Activity',
      displayOrder: 2,
    },
    {
      slug: 'liver',
      name: 'Liver',
      categoryType: 'ORGAN',
      description: 'Multifunctional organ supporting detoxification, protein synthesis, and digestion.',
      educationalNote: 'Educational programs highlight hepatic regeneration concepts and institutional matching protocols.',
      preservationWindow: '8–12 hours (educational reference)',
      iconName: 'ShieldPlus',
      displayOrder: 3,
    },
    {
      slug: 'lungs',
      name: 'Lungs',
      categoryType: 'ORGAN',
      description: 'Respiratory organs responsible for oxygen intake and carbon dioxide exchange.',
      educationalNote: 'Pulmonary donation awareness underscores strict respiratory screening and hospital coordination.',
      preservationWindow: '4–6 hours (educational reference)',
      iconName: 'Wind',
      displayOrder: 4,
    },
    {
      slug: 'pancreas',
      name: 'Pancreas',
      categoryType: 'ORGAN',
      description: 'Endocrine and exocrine gland that produces insulin and digestive enzymes.',
      educationalNote: 'Studied in academic medicine for metabolic regulation and islet-cell research.',
      preservationWindow: '12–18 hours (educational reference)',
      iconName: 'Droplets',
      displayOrder: 5,
    },
    {
      slug: 'intestines',
      name: 'Intestines',
      categoryType: 'ORGAN',
      description: 'Digestive tract segments responsible for nutrient and water absorption.',
      educationalNote: 'Specialized multi-disciplinary centers coordinate rare intestinal rehabilitation cases.',
      preservationWindow: '6–10 hours (educational reference)',
      iconName: 'Layers',
      displayOrder: 6,
    },
    {
      slug: 'cornea',
      name: 'Cornea',
      categoryType: 'TISSUE',
      description: 'Transparent front layer of the eye that focuses incoming light onto the retina.',
      educationalNote: 'Corneal tissue pledges help restore vision for individuals with corneal blindness.',
      preservationWindow: 'Up to 14 days in eye banks',
      iconName: 'Eye',
      displayOrder: 7,
    },
    {
      slug: 'skin',
      name: 'Skin',
      categoryType: 'TISSUE',
      description: 'Protective outer tissue used in reconstructive and burn-care education.',
      educationalNote: 'Tissue banks process donated skin grafts to support severe burn recovery.',
      preservationWindow: 'Cryopreserved storage',
      iconName: 'Sparkles',
      displayOrder: 8,
    },
    {
      slug: 'bone',
      name: 'Bone',
      categoryType: 'TISSUE',
      description: 'Structural musculoskeletal tissue used in orthopedic reconstruction education.',
      educationalNote: 'Bone allografts assist in limb-sparing and reconstructive orthopedic procedures.',
      preservationWindow: 'Processed tissue bank storage',
      iconName: 'Bone',
      displayOrder: 9,
    },
    {
      slug: 'heart-valves',
      name: 'Heart Valves',
      categoryType: 'TISSUE',
      description: 'Specialized cardiac tissue valves that regulate unidirectional blood flow.',
      educationalNote: 'Cryopreserved heart valves are studied for congenital heart defect repair.',
      preservationWindow: 'Cryopreserved tissue storage',
      iconName: 'HeartPulse',
      displayOrder: 10,
    },
  ];

  const categoriesMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const record = await prisma.organCategory.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    categoriesMap.set(cat.slug, record.id);
  }

  // 4. Demo Users for All 6 Roles
  const demoPasswordHash = await bcrypt.hash('Demo@1234', 12);

  async function upsertDemoUser(email: string, fullName: string, phone: string, roleName: RoleName) {
    const user = await prisma.user.upsert({
      where: { email },
      update: { fullName, phone, emailVerified: true, status: 'ACTIVE' },
      create: {
        email,
        passwordHash: demoPasswordHash,
        fullName,
        phone,
        emailVerified: true,
        status: 'ACTIVE',
      },
    });
    const roleId = rolesMap.get(roleName)!;
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId } },
      update: {},
      create: { userId: user.id, roleId },
    });
    return user;
  }

  const adminUser = await upsertDemoUser('admin@lifebridge.demo', 'Dr. Kavitha Rao (Demo Admin)', '+91-90001-00001', RoleName.SUPER_ADMIN);
  const hospitalAdmin1 = await upsertDemoUser('hospital@lifebridge.demo', 'Rajesh Menon (Hospital Admin)', '+91-90001-00002', RoleName.HOSPITAL_ADMIN);
  const hospitalAdmin2 = await upsertDemoUser('hospital2@lifebridge.demo', 'Sneha Kulkarni (Hospital Admin)', '+91-90001-00012', RoleName.HOSPITAL_ADMIN);
  const doctorUser1 = await upsertDemoUser('doctor@lifebridge.demo', 'Dr. Arjun Sharma', '+91-90001-00003', RoleName.DOCTOR);
  const doctorUser2 = await upsertDemoUser('doctor2@lifebridge.demo', 'Dr. Meera Nair', '+91-90001-00013', RoleName.DOCTOR);
  const coordUser1 = await upsertDemoUser('coordinator@lifebridge.demo', 'Ananya Deshmukh (Coordinator)', '+91-90001-00004', RoleName.TRANSPLANT_COORDINATOR);
  const donorUser1 = await upsertDemoUser('donor@lifebridge.demo', 'Aarav Verma (Demo Donor)', '+91-90001-00005', RoleName.ORGAN_DONOR);
  const donorUser2 = await upsertDemoUser('donor2@lifebridge.demo', 'Priya Iyer (Demo Donor)', '+91-90001-00015', RoleName.ORGAN_DONOR);
  const donorUser3 = await upsertDemoUser('donor3@lifebridge.demo', 'Vikram Patel (Demo Donor)', '+91-90001-00025', RoleName.ORGAN_DONOR);
  const recipientUser1 = await upsertDemoUser('recipient@lifebridge.demo', 'Rohan Das (Demo Recipient)', '+91-90001-00006', RoleName.ORGAN_RECIPIENT);
  const recipientUser2 = await upsertDemoUser('recipient2@lifebridge.demo', 'Lakshmi Reddy (Demo Recipient)', '+91-90001-00016', RoleName.ORGAN_RECIPIENT);

  // 5. Hospitals
  const hosp1 = await prisma.hospital.upsert({
    where: { registrationReference: 'HOSP-AP-2026-001' },
    update: {},
    create: {
      adminUserId: hospitalAdmin1.id,
      registrationReference: 'HOSP-AP-2026-001',
      name: 'Coastal Care Teaching Hospital (Demo)',
      hospitalType: 'Tertiary Academic Medical Center',
      email: 'contact@coastalcare.demo',
      contactNumber: '+91-883-2400111',
      state: 'Andhra Pradesh',
      district: 'East Godavari',
      address: 'NH-16 Health Campus, Rajahmundry, Andhra Pradesh',
      authorizedCoordinator: 'Ananya Deshmukh',
      verificationStatus: VerificationStatus.VERIFIED,
      verifiedAt: new Date(),
    },
  });

  const hosp2 = await prisma.hospital.upsert({
    where: { registrationReference: 'HOSP-TS-2026-002' },
    update: {},
    create: {
      adminUserId: hospitalAdmin2.id,
      registrationReference: 'HOSP-TS-2026-002',
      name: 'Deccan Institute of Transplant Sciences (Demo)',
      hospitalType: 'Multi-Specialty Teaching Hospital',
      email: 'contact@deccanmed.demo',
      contactNumber: '+91-40-23114455',
      state: 'Telangana',
      district: 'Hyderabad',
      address: 'Jubilee Medical Corridor, Hyderabad, Telangana',
      authorizedCoordinator: 'Suresh Babu',
      verificationStatus: VerificationStatus.VERIFIED,
      verifiedAt: new Date(),
    },
  });

  const hosp3 = await prisma.hospital.upsert({
    where: { registrationReference: 'HOSP-KA-2026-003' },
    update: {},
    create: {
      registrationReference: 'HOSP-KA-2026-003',
      name: 'Sahyadri Regional Medical Foundation (Demo)',
      hospitalType: 'Regional Referral Center',
      email: 'info@sahyadrimed.demo',
      contactNumber: '+91-80-41129900',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      address: '42 Wellness Avenue, Bengaluru, Karnataka',
      authorizedCoordinator: 'Nandini Rao',
      verificationStatus: VerificationStatus.PENDING,
    },
  });

  for (const deptName of ['Nephrology & Renal Care', 'Cardiology & Thoracic', 'Hepatology', 'Ophthalmology & Eye Bank']) {
    await prisma.hospitalDepartment.upsert({
      where: { hospitalId_name: { hospitalId: hosp1.id, name: deptName } },
      update: {},
      create: { hospitalId: hosp1.id, name: deptName, headName: 'Dr. Arjun Sharma' },
    });
  }

  // 6. Doctors & Coordinators
  const doc1 = await prisma.doctor.upsert({
    where: { userId: doctorUser1.id },
    update: {},
    create: {
      userId: doctorUser1.id,
      hospitalId: hosp1.id,
      registrationNumber: 'MED-DEMO-1001',
      specialization: 'Nephrology & Transplant Education',
      department: 'Nephrology & Renal Care',
      qualification: 'MD, DM (Nephrology)',
      experienceYears: 12,
    },
  });

  await prisma.doctor.upsert({
    where: { userId: doctorUser2.id },
    update: {},
    create: {
      userId: doctorUser2.id,
      hospitalId: hosp2.id,
      registrationNumber: 'MED-DEMO-1002',
      specialization: 'Hepatobiliary Surgery',
      department: 'Hepatology',
      qualification: 'MS, MCh',
      experienceYears: 9,
    },
  });

  const coord1 = await prisma.coordinator.upsert({
    where: { userId: coordUser1.id },
    update: {},
    create: {
      userId: coordUser1.id,
      hospitalId: hosp1.id,
      employeeCode: 'COORD-DEMO-01',
      department: 'Transplant Coordination',
      shiftInfo: 'Day Shift (09:00 - 18:00)',
      availability: 'AVAILABLE',
    },
  });

  // 7. Synthetic Donor Profiles
  const donor1 = await prisma.donorProfile.upsert({
    where: { userId: donorUser1.id },
    update: {},
    create: {
      userId: donorUser1.id,
      donorCode: 'LBD-2026-1001',
      fullName: 'Aarav Verma',
      dateOfBirth: new Date('1994-05-14'),
      bloodGroup: BloodGroup.O_POS,
      email: donorUser1.email,
      mobileNumber: '+91-90001-00005',
      state: 'Andhra Pradesh',
      district: 'East Godavari',
      address: '14-2 Academic Enclave, Rajahmundry (Synthetic Address)',
      emergencyContact: 'Meena Verma (+91-90000-11111)',
      preferredHospitalId: hosp1.id,
      verificationStatus: VerificationStatus.VERIFIED,
      consentStatus: 'ACTIVE',
      registrationDate: new Date('2026-09-12'),
    },
  });

  const donor2 = await prisma.donorProfile.upsert({
    where: { userId: donorUser2.id },
    update: {},
    create: {
      userId: donorUser2.id,
      donorCode: 'LBD-2026-1002',
      fullName: 'Priya Iyer',
      dateOfBirth: new Date('1991-11-22'),
      bloodGroup: BloodGroup.A_POS,
      email: donorUser2.email,
      mobileNumber: '+91-90001-00015',
      state: 'Telangana',
      district: 'Hyderabad',
      address: '88 Demo Park Road, Hyderabad (Synthetic Address)',
      emergencyContact: 'Karthik Iyer (+91-90000-22222)',
      preferredHospitalId: hosp2.id,
      verificationStatus: VerificationStatus.PENDING,
      consentStatus: 'ACTIVE',
      registrationDate: new Date('2026-10-18'),
    },
  });

  const donor3 = await prisma.donorProfile.upsert({
    where: { userId: donorUser3.id },
    update: {},
    create: {
      userId: donorUser3.id,
      donorCode: 'LBD-2026-1003',
      fullName: 'Vikram Patel',
      dateOfBirth: new Date('1988-03-08'),
      bloodGroup: BloodGroup.B_POS,
      email: donorUser3.email,
      mobileNumber: '+91-90001-00025',
      state: 'Andhra Pradesh',
      district: 'Visakhapatnam',
      address: '21 Beach Demo Colony, Visakhapatnam (Synthetic Address)',
      emergencyContact: 'Neha Patel (+91-90000-33333)',
      preferredHospitalId: hosp1.id,
      verificationStatus: VerificationStatus.VERIFIED,
      consentStatus: 'ACTIVE',
      registrationDate: new Date('2026-11-05'),
    },
  });

  for (const [dId, slugs] of [
    [donor1.id, ['kidneys', 'cornea', 'liver']],
    [donor2.id, ['heart', 'lungs', 'cornea']],
    [donor3.id, ['kidneys', 'pancreas']],
  ] as [string, string[]][]) {
    for (const slug of slugs) {
      const catId = categoriesMap.get(slug)!;
      await prisma.donorPreference.upsert({
        where: { donorProfileId_organCategoryId: { donorProfileId: dId, organCategoryId: catId } },
        update: {},
        create: { donorProfileId: dId, organCategoryId: catId },
      });
    }
    const existingConsent = await prisma.donorConsentRecord.findFirst({ where: { donorProfileId: dId } });
    if (!existingConsent) {
      await prisma.donorConsentRecord.create({
        data: {
          donorProfileId: dId,
          acknowledgedDemo: true,
          acknowledgedNonLegal: true,
          donationScope: 'EDUCATIONAL_PLEDGE',
          status: 'ACTIVE',
        },
      });
    }
  }

  // 8. Synthetic Recipient Profiles & Case Records
  const rec1 = await prisma.recipientProfile.upsert({
    where: { userId: recipientUser1.id },
    update: {},
    create: {
      userId: recipientUser1.id,
      recipientCode: 'LBR-2026-2001',
      caseReferenceNumber: 'CASE-2026-5001',
      fullName: 'Rohan Das',
      age: 42,
      bloodGroup: BloodGroup.O_POS,
      organCategoryId: categoriesMap.get('kidneys')!,
      hospitalId: hosp1.id,
      assignedDoctorId: doc1.id,
      assignedCoordinatorId: coord1.id,
      state: 'Andhra Pradesh',
      district: 'East Godavari',
      verificationStatus: VerificationStatus.VERIFIED,
      caseSummary: 'Synthetic academic demonstration case for renal evaluation and hospital coordination workflow.',
    },
  });

  const rec2 = await prisma.recipientProfile.upsert({
    where: { userId: recipientUser2.id },
    update: {},
    create: {
      userId: recipientUser2.id,
      recipientCode: 'LBR-2026-2002',
      caseReferenceNumber: 'CASE-2026-5002',
      fullName: 'Lakshmi Reddy',
      age: 35,
      bloodGroup: BloodGroup.A_POS,
      organCategoryId: categoriesMap.get('cornea')!,
      hospitalId: hosp1.id,
      assignedDoctorId: doc1.id,
      assignedCoordinatorId: coord1.id,
      state: 'Andhra Pradesh',
      district: 'Kakinada',
      verificationStatus: VerificationStatus.PENDING,
      caseSummary: 'Synthetic academic demonstration case for corneal tissue review and appointment tracking.',
    },
  });

  const case1 = await prisma.caseRecord.upsert({
    where: { caseNumber: 'CASE-2026-5001' },
    update: {},
    create: {
      caseNumber: 'CASE-2026-5001',
      recipientProfileId: rec1.id,
      organCategoryId: categoriesMap.get('kidneys')!,
      hospitalId: hosp1.id,
      doctorId: doc1.id,
      coordinatorId: coord1.id,
      title: 'Renal Evaluation Demonstration Case – Rohan Das',
      description: 'Academic workflow tracking from registration through verification and coordinator assignment.',
      doctorNotes: 'Synthetic demonstration evaluation complete. Educational compatibility simulation reviewed.',
      coordinatorNotes: 'Initial appointment scheduled with Coastal Care Teaching Hospital.',
      reviewStatus: 'REVIEWED_DEMO',
      status: CaseStatus.COORDINATOR_ASSIGNED,
    },
  });

  const case2 = await prisma.caseRecord.upsert({
    where: { caseNumber: 'CASE-2026-5002' },
    update: {},
    create: {
      caseNumber: 'CASE-2026-5002',
      recipientProfileId: rec2.id,
      organCategoryId: categoriesMap.get('cornea')!,
      hospitalId: hosp1.id,
      doctorId: doc1.id,
      coordinatorId: coord1.id,
      title: 'Corneal Tissue Review Case – Lakshmi Reddy',
      description: 'Synthetic corneal evaluation workflow awaiting hospital document verification.',
      reviewStatus: 'PENDING_REVIEW',
      status: CaseStatus.UNDER_VERIFICATION,
    },
  });

  const histCount = await prisma.caseStatusHistory.count({ where: { caseRecordId: case1.id } });
  if (histCount === 0) {
    await prisma.caseStatusHistory.createMany({
      data: [
        { caseRecordId: case1.id, changedById: recipientUser1.id, toStatus: CaseStatus.REGISTERED, remarks: 'Case registered in recipient portal' },
        { caseRecordId: case1.id, changedById: hospitalAdmin1.id, fromStatus: CaseStatus.REGISTERED, toStatus: CaseStatus.VERIFIED, remarks: 'Hospital verified synthetic profile' },
        { caseRecordId: case1.id, changedById: coordUser1.id, fromStatus: CaseStatus.VERIFIED, toStatus: CaseStatus.COORDINATOR_ASSIGNED, remarks: 'Coordinator assigned for appointment tracking' },
      ],
    });
  }

  // 9. Appointments, Referrals & Simulations
  await prisma.appointment.upsert({
    where: { appointmentCode: 'APT-2026-3001' },
    update: {},
    create: {
      appointmentCode: 'APT-2026-3001',
      hospitalId: hosp1.id,
      donorProfileId: donor1.id,
      doctorId: doc1.id,
      coordinatorId: coord1.id,
      title: 'Donor Awareness Counseling Session',
      purpose: 'Educational briefing on LifeBridge academic pledge workflow',
      scheduledAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      location: 'Block B, Counseling Room 2',
      status: 'SCHEDULED',
    },
  });

  await prisma.appointment.upsert({
    where: { appointmentCode: 'APT-2026-3002' },
    update: {},
    create: {
      appointmentCode: 'APT-2026-3002',
      hospitalId: hosp1.id,
      recipientProfileId: rec1.id,
      caseRecordId: case1.id,
      doctorId: doc1.id,
      coordinatorId: coord1.id,
      title: 'Synthetic Case Documentation Review',
      purpose: 'Verify uploaded educational forms and case timeline',
      scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      location: 'Nephrology Wing, Suite 104',
      status: 'SCHEDULED',
    },
  });

  await prisma.referral.upsert({
    where: { referralCode: 'REF-2026-4001' },
    update: {},
    create: {
      referralCode: 'REF-2026-4001',
      caseRecordId: case1.id,
      fromHospitalId: hosp1.id,
      toHospitalId: hosp2.id,
      doctorId: doc1.id,
      coordinatorId: coord1.id,
      reason: 'Inter-hospital educational consultation demonstration',
      status: 'PENDING',
    },
  });

  const simCount = await prisma.compatibilitySimulation.count();
  if (simCount === 0) {
    await prisma.compatibilitySimulation.createMany({
      data: [
        {
          runByUserId: doctorUser1.id,
          donorProfileId: donor1.id,
          recipientProfileId: rec1.id,
          caseRecordId: case1.id,
          donorBloodGroup: BloodGroup.O_POS,
          recipientBloodGroup: BloodGroup.O_POS,
          organCategorySlug: 'kidneys',
          recordComplete: true,
          hospitalVerified: true,
          outcome: SimulationOutcome.EDUCATIONAL_COMPATIBLE,
          explanation: 'Educational scenario compatible: O+ donor and O+ recipient satisfy baseline ABO educational rules for kidneys with verified records.',
        },
        {
          runByUserId: coordUser1.id,
          donorBloodGroup: BloodGroup.B_POS,
          recipientBloodGroup: BloodGroup.A_POS,
          organCategorySlug: 'liver',
          recordComplete: true,
          hospitalVerified: true,
          outcome: SimulationOutcome.EDUCATIONAL_INCOMPATIBLE,
          explanation: 'Educational scenario incompatible under standard ABO educational rules (B+ to A+ for liver).',
        },
      ],
    });
  }

  // 10. CMS Categories, Posts, Pages, FAQs, Campaigns, Announcements
  const catEdu = await prisma.cmsCategory.upsert({
    where: { slug: 'awareness-education' },
    update: {},
    create: { slug: 'awareness-education', name: 'Awareness & Education', description: 'Educational guides on organ and tissue donation' },
  });
  const catNews = await prisma.cmsCategory.upsert({
    where: { slug: 'news-announcements' },
    update: {},
    create: { slug: 'news-announcements', name: 'News & Announcements', description: 'Platform notices and awareness drives' },
  });

  const postsData = [
    {
      slug: 'understanding-organ-and-tissue-donation',
      title: 'Understanding Organ and Tissue Donation: A Guide for Students & Families',
      excerpt: 'Learn the difference between organ and tissue pledges, verification workflows, and why institutional oversight matters.',
      content: 'Organ and tissue donation awareness empowers families to have informed conversations. In this academic demonstration platform, users explore how donor registration, hospital verification, and transplant coordination interact while actual clinical allocation remains strictly with authorized medical authorities.',
      postType: 'ARTICLE',
      categoryId: catEdu.id,
      authorId: adminUser.id,
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date(),
    },
    {
      slug: 'myths-vs-facts-in-organ-donation',
      title: 'Myths vs. Facts: Addressing Common Questions About Organ Donation',
      excerpt: 'Clarifying ethical principles, age eligibility rules, and the non-commercial nature of authorized donation registries.',
      content: 'Organ donation is strictly altruistic and governed by national health regulations. Organ trading or monetary exchange is illegal and unethical. Education and transparent hospital verification help build public trust.',
      postType: 'ARTICLE',
      categoryId: catEdu.id,
      authorId: adminUser.id,
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date(),
    },
    {
      slug: 'giet-campus-awareness-symposium-demo',
      title: 'Annual Healthcare Technology & Organ Awareness Seminar (Demo Notice)',
      excerpt: 'Synthetic announcement showcasing how LifeBridge CMS publishes campus awareness events without editing code.',
      content: 'Join our academic showcase demonstrating full-stack healthcare workflow software, role-based portals, and educational compatibility rules.',
      postType: 'NEWS',
      categoryId: catNews.id,
      authorId: adminUser.id,
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date(),
    },
  ];

  for (const post of postsData) {
    await prisma.cmsPost.upsert({ where: { slug: post.slug }, update: post, create: post });
  }

  const pagesData = [
    {
      slug: 'about',
      title: 'About LifeBridge',
      subtitle: 'Centralized Academic Organ Donor Awareness & Workflow Platform',
      content: 'LifeBridge is a full-stack academic project built to demonstrate digital organ donation awareness, prospective donor pledging, synthetic recipient case tracking, hospital verification, and transplant coordination. All records in this environment are synthetic demonstration data.',
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date(),
    },
    {
      slug: 'privacy-policy',
      title: 'Privacy Policy (Academic Demonstration)',
      subtitle: 'Data minimization and synthetic data guidelines',
      content: 'LifeBridge operates strictly with synthetic demonstration data. Users must never upload real Aadhaar numbers, genuine medical records, or sensitive personal health identifiers. Public pages never expose private donor contact information, addresses, or recipient case files.',
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date(),
    },
    {
      slug: 'terms',
      title: 'Terms and Conditions',
      subtitle: 'Academic scope and prohibition of commercial organ activities',
      content: 'This software is an educational demonstration. Registration on LifeBridge does not constitute official legal or medical organ donation authorization. Organ trading, payment for organs, auctions, and unauthorized allocation are strictly prohibited.',
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date(),
    },
  ];

  for (const page of pagesData) {
    await prisma.cmsPage.upsert({ where: { slug: page.slug }, update: page, create: { ...page, authorId: adminUser.id } });
  }

  const faqCount = await prisma.faq.count();
  if (faqCount === 0) {
    await prisma.faq.createMany({
      data: [
        {
          question: 'Is LifeBridge an official government or hospital transplant registry?',
          answer: 'No. LifeBridge is an academic demonstration project using synthetic data. Actual organ donation authorization and transplant allocation remain solely with authorized medical institutions and government transplant authorities.',
          category: 'Academic Scope',
          displayOrder: 1,
        },
        {
          question: 'Can minors (under 18) register as donors in the workflow?',
          answer: 'Users under 18 can explore all educational resources on LifeBridge, but the system blocks underage users from entering the donation authorization workflow.',
          category: 'Eligibility',
          displayOrder: 2,
        },
        {
          question: 'What information is encoded in the Donor Registration Card QR code?',
          answer: 'The QR code contains only non-private demonstration verification metadata (registration ID, verification status, and academic disclaimer). It never encodes phone numbers, addresses, or private health details.',
          category: 'Privacy & Cards',
          displayOrder: 3,
        },
        {
          question: 'Can donors and recipients contact each other directly?',
          answer: 'No. Direct donor-recipient contact, independent organ arrangements, or commercial transactions are strictly prohibited by platform architecture.',
          category: 'Ethics & Compliance',
          displayOrder: 4,
        },
      ],
    });
  }

  await prisma.awarenessCampaign.upsert({
    where: { slug: 'gift-of-life-campus-drive-2026' },
    update: {},
    create: {
      slug: 'gift-of-life-campus-drive-2026',
      createdById: adminUser.id,
      title: 'Gift of Life – Youth Organ Awareness Drive 2026',
      summary: 'Interactive educational workshops on blood group compatibility, eye donation, and verified hospital workflows.',
      content: 'This campaign demonstrates regional awareness scheduling, educational talks, and digital donor pledge information booths.',
      location: 'Rajahmundry & Visakhapatnam Campuses (Demo)',
      startDate: new Date('2026-11-15'),
      endDate: new Date('2026-12-30'),
      status: ContentStatus.PUBLISHED,
    },
  });

  const annCount = await prisma.announcement.count();
  if (annCount === 0) {
    await prisma.announcement.create({
      data: {
        createdById: adminUser.id,
        title: 'Academic Demonstration Mode Active',
        content: 'All data shown in LifeBridge is synthetic demonstration data for academic evaluation.',
        isGlobal: true,
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
    });
  }

  // 11. Notifications & Support Ticket
  const notifCount = await prisma.notification.count();
  if (notifCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: donorUser1.id,
          category: NotificationCategory.VERIFICATION_UPDATE,
          title: 'Hospital Verification Complete',
          message: 'Your synthetic donor profile LBD-2026-1001 has been verified by Coastal Care Teaching Hospital.',
          actionUrl: '/donor/dashboard',
        },
        {
          userId: recipientUser1.id,
          category: NotificationCategory.CASE_STATUS_CHANGE,
          title: 'Coordinator Assigned to Case',
          message: 'Transplant Coordinator Ananya Deshmukh has been assigned to CASE-2026-5001.',
          actionUrl: '/recipient/dashboard',
        },
        {
          targetRole: RoleName.SUPER_ADMIN,
          category: NotificationCategory.VERIFICATION_UPDATE,
          title: 'Pending Hospital Verification',
          message: 'Sahyadri Regional Medical Foundation (Demo) is awaiting Super Admin verification.',
          actionUrl: '/admin/hospitals',
        },
      ],
    });
  }

  await prisma.supportTicket.upsert({
    where: { ticketNumber: 'TKT-2026-9001' },
    update: {},
    create: {
      ticketNumber: 'TKT-2026-9001',
      userId: recipientUser1.id,
      contactName: 'Rohan Das',
      contactEmail: recipientUser1.email,
      subject: 'Question about synthetic document formats',
      category: 'DOCUMENTATION',
      priority: 'MEDIUM',
      status: 'OPEN',
      messages: {
        create: {
          senderId: recipientUser1.id,
          senderName: 'Rohan Das',
          message: 'Which file formats are accepted for uploading synthetic case documents?',
        },
      },
    },
  });

  // 12. System Settings
  const settingsData = [
    { key: 'site_name', value: 'LifeBridge – Organ Donor Management System', group: 'BRANDING', isPublic: true },
    { key: 'site_tagline', value: 'Connecting Awareness, Verification, and Transplant Coordination (Academic Demo)', group: 'BRANDING', isPublic: true },
    { key: 'contact_email', value: 'support@lifebridge.demo', group: 'CONTACT', isPublic: true },
    { key: 'contact_phone', value: '+91-1800-000-DEMO', group: 'CONTACT', isPublic: true },
    { key: 'contact_address', value: 'Department of Artificial Intelligence, GIET Polytechnic College (Academic Showcase)', group: 'CONTACT', isPublic: true },
    { key: 'footer_disclaimer', value: 'Academic Demonstration Platform using synthetic data only. Medical decisions remain with authorized transplant authorities.', group: 'FOOTER', isPublic: true },
    { key: 'seo_default_title', value: 'LifeBridge | Organ Donor Management & Awareness System', group: 'SEO', isPublic: true },
    { key: 'seo_default_description', value: 'Centralized academic platform for organ donation awareness, prospective donor pledges, hospital verification, and transplant coordination.', group: 'SEO', isPublic: true },
  ];

  for (const s of settingsData) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: s,
      create: s,
    });
  }

  console.log('✅ Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
