import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'LifeBridge – Organ Donor Management System API',
      version: '1.0.0',
      description:
        'Versioned REST API for the LifeBridge academic demonstration platform. All clinical/medical data is synthetic; actual medical decisions remain with authorized transplant authorities.',
    },
    servers: [
      {
        url: `${env.API_URL}/api/v1`,
        description: 'Primary API v1 Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'accessToken',
        },
      },
    },
    paths: {
      '/health': { get: { tags: ['System'], summary: 'Health check endpoint', responses: { '200': { description: 'OK' } } } },
      '/auth/register': { post: { tags: ['Auth'], summary: 'Register user account by role', responses: { '201': { description: 'Created' } } } },
      '/auth/login': { post: { tags: ['Auth'], summary: 'Authenticate user and issue JWT cookies', responses: { '200': { description: 'Authenticated' } } } },
      '/auth/logout': { post: { tags: ['Auth'], summary: 'Invalidate session and clear cookies', responses: { '200': { description: 'Logged out' } } } },
      '/auth/refresh': { post: { tags: ['Auth'], summary: 'Rotate refresh token and issue new access token', responses: { '200': { description: 'Refreshed' } } } },
      '/auth/forgot-password': { post: { tags: ['Auth'], summary: 'Request password reset token', responses: { '200': { description: 'Token created' } } } },
      '/auth/reset-password': { post: { tags: ['Auth'], summary: 'Reset password using token', responses: { '200': { description: 'Password reset' } } } },
      '/auth/verify-email': { post: { tags: ['Auth'], summary: 'Verify email token', responses: { '200': { description: 'Email verified' } } } },
      '/auth/me': { get: { tags: ['Auth'], summary: 'Get authenticated user profile and roles', responses: { '200': { description: 'Profile retrieved' } } } },
      '/donors': {
        get: { tags: ['Donors'], summary: 'List donor profiles (RBAC scoped)', responses: { '200': { description: 'List of donors' } } },
        post: { tags: ['Donors'], summary: 'Create donor profile (18+ enforcement)', responses: { '201': { description: 'Donor profile created' } } },
      },
      '/donors/{id}': {
        get: { tags: ['Donors'], summary: 'Get donor profile by ID', responses: { '200': { description: 'Donor profile' } } },
        patch: { tags: ['Donors'], summary: 'Update permitted donor profile fields', responses: { '200': { description: 'Updated' } } },
      },
      '/donors/{id}/verify': { post: { tags: ['Donors'], summary: 'Hospital verification of donor profile', responses: { '200': { description: 'Verified' } } } },
      '/donors/{id}/withdraw': { post: { tags: ['Donors'], summary: 'Withdraw donor registration and consent', responses: { '200': { description: 'Withdrawn' } } } },
      '/donors/{id}/card': { get: { tags: ['Donors'], summary: 'Download Donor Registration Card PDF with QR', responses: { '200': { description: 'PDF binary' } } } },
      '/recipients': {
        get: { tags: ['Recipients'], summary: 'List recipient cases (RBAC scoped)', responses: { '200': { description: 'List of recipients' } } },
        post: { tags: ['Recipients'], summary: 'Register synthetic recipient case', responses: { '201': { description: 'Recipient registered' } } },
      },
      '/recipients/{id}': {
        get: { tags: ['Recipients'], summary: 'Get recipient case by ID', responses: { '200': { description: 'Recipient profile' } } },
        patch: { tags: ['Recipients'], summary: 'Update recipient profile', responses: { '200': { description: 'Updated' } } },
      },
      '/recipients/{id}/verify': { post: { tags: ['Recipients'], summary: 'Hospital verification of recipient case', responses: { '200': { description: 'Verified' } } } },
      '/recipients/{id}/status': { get: { tags: ['Recipients'], summary: 'Get recipient status & timeline', responses: { '200': { description: 'Status' } } } },
      '/hospitals': {
        get: { tags: ['Hospitals'], summary: 'List hospitals (public verified directory or admin all)', responses: { '200': { description: 'Hospitals' } } },
        post: { tags: ['Hospitals'], summary: 'Register a hospital (starts PENDING)', responses: { '201': { description: 'Created' } } },
      },
      '/hospitals/{id}': {
        get: { tags: ['Hospitals'], summary: 'Get hospital details', responses: { '200': { description: 'Hospital' } } },
        patch: { tags: ['Hospitals'], summary: 'Update hospital information', responses: { '200': { description: 'Updated' } } },
      },
      '/hospitals/{id}/approve': { post: { tags: ['Hospitals'], summary: 'Super Admin approve hospital', responses: { '200': { description: 'Approved' } } } },
      '/hospitals/{id}/suspend': { post: { tags: ['Hospitals'], summary: 'Super Admin suspend hospital', responses: { '200': { description: 'Suspended' } } } },
      '/doctors': { get: { tags: ['Doctors'], summary: 'List doctors' }, post: { tags: ['Doctors'], summary: 'Create doctor' } },
      '/coordinators': { get: { tags: ['Coordinators'], summary: 'List coordinators' }, post: { tags: ['Coordinators'], summary: 'Create coordinator' } },
      '/organ-categories': { get: { tags: ['Organ Categories'], summary: 'List organ & tissue categories' } },
      '/cases': { get: { tags: ['Cases'], summary: 'List demonstration cases' }, post: { tags: ['Cases'], summary: 'Create demonstration case' } },
      '/appointments': { get: { tags: ['Appointments'], summary: 'List appointments' }, post: { tags: ['Appointments'], summary: 'Schedule appointment' } },
      '/referrals': { get: { tags: ['Referrals'], summary: 'List hospital referrals' }, post: { tags: ['Referrals'], summary: 'Create referral' } },
      '/simulations': { get: { tags: ['Simulations'], summary: 'List simulation runs' }, post: { tags: ['Simulations'], summary: 'Run rule-based compatibility simulation' } },
      '/documents': { get: { tags: ['Documents'], summary: 'List case documents' }, post: { tags: ['Documents'], summary: 'Upload synthetic document' } },
      '/notifications': { get: { tags: ['Notifications'], summary: 'List user notifications' } },
      '/cms/public': { get: { tags: ['CMS'], summary: 'Fetch public CMS pages, posts, FAQs, campaigns, settings' } },
      '/analytics/overview': { get: { tags: ['Analytics'], summary: 'Database-driven dashboard analytics' } },
      '/reports/export': { get: { tags: ['Reports'], summary: 'Export PDF or CSV report' } },
      '/support/tickets': { get: { tags: ['Support'], summary: 'List support tickets' }, post: { tags: ['Support'], summary: 'Create support ticket' } },
      '/audit-logs': { get: { tags: ['Audit'], summary: 'List audit & login logs (Super Admin)' } },
      '/settings': { get: { tags: ['Settings'], summary: 'Get system settings' }, patch: { tags: ['Settings'], summary: 'Update system settings' } },
    },
  },
  apis: [],
};

export const swaggerSpec = swaggerJsdoc(options);
