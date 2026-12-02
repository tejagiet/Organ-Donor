import request from 'supertest';
import { describe, expect, it, beforeAll } from 'vitest';
import app from '../server/app';
import { prisma } from '../server/config/prisma';

describe('LifeBridge REST API Integration Suite', () => {
  let adminCookie: string[] = [];
  let donorCookie: string[] = [];
  let recipientCookie: string[] = [];
  let hospitalCookie: string[] = [];
  let createdHospitalId = '';
  let createdPostId = '';

  beforeAll(async () => {
    const dbOk = await prisma.$queryRaw`SELECT 1`;
    expect(dbOk).toBeTruthy();
  });

  it('GET /api/v1/health returns 200 and connected database status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.database).toBe('connected');
  });

  it('POST /api/v1/auth/login rejects invalid credentials with 401', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@lifebridge.demo',
      password: 'WrongPassword123',
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/v1/auth/login succeeds for all seeded roles', async () => {
    const adminRes = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@lifebridge.demo',
      password: 'Demo@1234',
    });
    expect(adminRes.status).toBe(200);
    adminCookie = adminRes.headers['set-cookie'] as unknown as string[];

    const donorRes = await request(app).post('/api/v1/auth/login').send({
      email: 'donor@lifebridge.demo',
      password: 'Demo@1234',
    });
    expect(donorRes.status).toBe(200);
    donorCookie = donorRes.headers['set-cookie'] as unknown as string[];

    const recRes = await request(app).post('/api/v1/auth/login').send({
      email: 'recipient@lifebridge.demo',
      password: 'Demo@1234',
    });
    expect(recRes.status).toBe(200);
    recipientCookie = recRes.headers['set-cookie'] as unknown as string[];

    const hospRes = await request(app).post('/api/v1/auth/login').send({
      email: 'hospital@lifebridge.demo',
      password: 'Demo@1234',
    });
    expect(hospRes.status).toBe(200);
    hospitalCookie = hospRes.headers['set-cookie'] as unknown as string[];
  });

  it('POST /api/v1/auth/register rejects duplicate email with 409', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'donor@lifebridge.demo',
      password: 'Password123',
      fullName: 'Duplicate Donor',
      role: 'ORGAN_DONOR',
    });
    expect(res.status).toBe(409);
  });

  it('GET /api/v1/admin/users blocks unauthenticated (401) and non-admin (403)', async () => {
    const unauth = await request(app).get('/api/v1/admin/users');
    expect(unauth.status).toBe(401);

    const forbidden = await request(app).get('/api/v1/admin/users').set('Cookie', donorCookie);
    expect(forbidden.status).toBe(403);

    const allowed = await request(app).get('/api/v1/admin/users').set('Cookie', adminCookie);
    expect(allowed.status).toBe(200);
    expect(Array.isArray(allowed.body.data)).toBe(true);
  });

  it('POST /api/v1/donors rejects underage donor (<18) with 400', async () => {
    const uniqueEmail = `minor_${Date.now()}@lifebridge.demo`;
    await request(app).post('/api/v1/auth/register').send({
      email: uniqueEmail,
      password: 'Password123',
      fullName: 'Minor Visitor',
      role: 'ORGAN_DONOR',
    });
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: uniqueEmail,
      password: 'Password123',
    });
    const minorCookie = loginRes.headers['set-cookie'] as unknown as string[];
    const organsRes = await request(app).get('/api/v1/organ-categories');
    const organId = organsRes.body.data[0].id;

    const res = await request(app)
      .post('/api/v1/donors')
      .set('Cookie', minorCookie)
      .send({
        fullName: 'Minor Visitor',
        dateOfBirth: '2015-01-01',
        bloodGroup: 'O_POS',
        email: uniqueEmail,
        mobileNumber: '9999999999',
        state: 'Andhra Pradesh',
        district: 'Kakinada',
        address: 'Synthetic Address',
        emergencyContact: 'Parent Demo',
        organCategoryIds: [organId],
        acknowledgedDemo: true,
        acknowledgedNonLegal: true,
      });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('UNDERAGE_DONOR_RESTRICTED');
  });

  it('Donor registration, PDF card download, and withdrawal workflow', async () => {
    const uniqueEmail = `adult_donor_${Date.now()}@lifebridge.demo`;
    await request(app).post('/api/v1/auth/register').send({
      email: uniqueEmail,
      password: 'Password123',
      fullName: 'Adult Demo Donor',
      role: 'ORGAN_DONOR',
    });
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: uniqueEmail,
      password: 'Password123',
    });
    const cookie = loginRes.headers['set-cookie'] as unknown as string[];
    const organsRes = await request(app).get('/api/v1/organ-categories');
    const organId = organsRes.body.data[0].id;

    const createRes = await request(app)
      .post('/api/v1/donors')
      .set('Cookie', cookie)
      .send({
        fullName: 'Adult Demo Donor',
        dateOfBirth: '1992-04-10',
        bloodGroup: 'A_POS',
        email: uniqueEmail,
        mobileNumber: '+91-9888877777',
        state: 'Andhra Pradesh',
        district: 'East Godavari',
        address: 'Synthetic Street 10',
        emergencyContact: 'Emergency Contact Demo',
        organCategoryIds: [organId],
        acknowledgedDemo: true,
        acknowledgedNonLegal: true,
      });
    expect(createRes.status).toBe(201);
    const donorId = createRes.body.data.id;

    const cardRes = await request(app).get(`/api/v1/donors/${donorId}/card`).set('Cookie', cookie);
    expect(cardRes.status).toBe(200);
    expect(cardRes.headers['content-type']).toContain('application/pdf');

    const withdrawRes = await request(app)
      .post(`/api/v1/donors/${donorId}/withdraw`)
      .set('Cookie', cookie)
      .send({ reason: 'Testing withdrawal' });
    expect(withdrawRes.status).toBe(200);
    expect(withdrawRes.body.data.consentStatus).toBe('WITHDRAWN');
  });

  it('Hospital registration starts PENDING and Super Admin approves it', async () => {
    const regRef = `HOSP-TEST-${Date.now()}`;
    const createRes = await request(app).post('/api/v1/hospitals').send({
      name: 'Test Teaching Hospital',
      registrationReference: regRef,
      hospitalType: 'Teaching Hospital',
      email: `hosp_${Date.now()}@lifebridge.demo`,
      contactNumber: '+91-8000012345',
      state: 'Telangana',
      district: 'Hyderabad',
      address: 'Synthetic Medical Campus',
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.verificationStatus).toBe('PENDING');
    createdHospitalId = createRes.body.data.id;

    const approveRes = await request(app)
      .post(`/api/v1/hospitals/${createdHospitalId}/approve`)
      .set('Cookie', adminCookie)
      .send({ remarks: 'Verified in test suite' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.verificationStatus).toBe('VERIFIED');
  });

  it('Recipient profile & assistance request lifecycle', async () => {
    const res = await request(app).get('/api/v1/recipients').set('Cookie', recipientCookie);
    expect(res.status).toBe(200);
    const rec = res.body.data.items[0];
    expect(rec).toBeTruthy();

    const reqRes = await request(app)
      .post(`/api/v1/recipients/${rec.id}/requests`)
      .set('Cookie', recipientCookie)
      .send({
        organCategoryId: rec.organCategoryId,
        requestType: 'ASSISTANCE_DEMO',
        summary: 'Synthetic assistance demonstration request from Vitest suite',
      });
    expect(reqRes.status).toBe(201);
  });

  it('Appointment creation, notification delivery, and report export (PDF & CSV)', async () => {
    const meHosp = await request(app).get('/api/v1/auth/me').set('Cookie', hospitalCookie);
    const hospId = meHosp.body.data.hospitalAdmin.id;

    const aptRes = await request(app)
      .post('/api/v1/appointments')
      .set('Cookie', hospitalCookie)
      .send({
        hospitalId: hospId,
        title: 'Test Verification Review',
        purpose: 'Automated API test appointment',
        scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        location: 'Room 101',
      });
    expect(aptRes.status).toBe(201);

    const notifRes = await request(app).get('/api/v1/notifications').set('Cookie', donorCookie);
    expect(notifRes.status).toBe(200);
    expect(Array.isArray(notifRes.body.data.notifications)).toBe(true);

    const pdfReport = await request(app)
      .post('/api/v1/reports/export')
      .set('Cookie', adminCookie)
      .send({ reportType: 'donors', format: 'PDF' });
    expect(pdfReport.status).toBe(200);
    expect(pdfReport.headers['content-type']).toContain('application/pdf');

    const csvReport = await request(app)
      .post('/api/v1/reports/export')
      .set('Cookie', adminCookie)
      .send({ reportType: 'cases', format: 'CSV' });
    expect(csvReport.status).toBe(200);
    expect(csvReport.headers['content-type']).toContain('text/csv');
  });

  it('CMS publishing & Educational Compatibility Simulation outcomes', async () => {
    const postRes = await request(app)
      .post('/api/v1/cms/posts')
      .set('Cookie', adminCookie)
      .send({
        title: 'Vitest CMS Publishing Check',
        excerpt: 'Verifying dynamic CMS publishing pipeline',
        content: 'Detailed educational content published during automated verification.',
        postType: 'ARTICLE',
        status: 'PUBLISHED',
      });
    expect(postRes.status).toBe(201);
    createdPostId = postRes.body.data.id;
    expect(createdPostId).toBeTruthy();

    const simCompat = await request(app)
      .post('/api/v1/simulations')
      .set('Cookie', adminCookie)
      .send({
        donorBloodGroup: 'O_NEG',
        recipientBloodGroup: 'A_POS',
        organCategorySlug: 'kidneys',
        recordComplete: true,
        hospitalVerified: true,
      });
    expect(simCompat.status).toBe(201);
    expect(simCompat.body.data.outcome).toBe('EDUCATIONAL_COMPATIBLE');

    const simIncompat = await request(app)
      .post('/api/v1/simulations')
      .set('Cookie', adminCookie)
      .send({
        donorBloodGroup: 'AB_POS',
        recipientBloodGroup: 'O_POS',
        organCategorySlug: 'heart',
        recordComplete: true,
        hospitalVerified: true,
      });
    expect(simIncompat.status).toBe(201);
    expect(simIncompat.body.data.outcome).toBe('EDUCATIONAL_INCOMPATIBLE');
  });

  it('Returns 404 for unknown routes and 400 for invalid payloads', async () => {
    const notFound = await request(app).get('/api/v1/nonexistent-endpoint');
    expect(notFound.status).toBe(404);

    const invalidLogin = await request(app).post('/api/v1/auth/login').send({ email: 'bad-email' });
    expect(invalidLogin.status).toBe(400);
  });
});
