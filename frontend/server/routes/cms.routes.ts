import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { createOrUpdateCmsPost, getPublicCmsBundle, upsertCmsPage } from '../services/cms.service';
import { sendSuccess } from '../utils/apiResponse';
import { sanitizeText } from '../utils/sanitize';
import {
  announcementSchema,
  campaignSchema,
  cmsPageSchema,
  cmsPostSchema,
  faqSchema,
} from '../validators/schemas';

const router = Router();

router.get('/public', async (_req, res, next) => {
  try {
    const bundle = await getPublicCmsBundle();
    return sendSuccess(res, bundle);
  } catch (err) {
    return next(err);
  }
});

router.get('/admin/all', authenticate, requireRole(RoleName.SUPER_ADMIN), async (_req, res, next) => {
  try {
    const [pages, posts, faqs, campaigns, announcements, categories] = await Promise.all([
      prisma.cmsPage.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: 'desc' } }),
      prisma.cmsPost.findMany({ where: { deletedAt: null }, include: { category: true }, orderBy: { createdAt: 'desc' } }),
      prisma.faq.findMany({ where: { deletedAt: null }, orderBy: { displayOrder: 'asc' } }),
      prisma.awarenessCampaign.findMany({ where: { deletedAt: null }, orderBy: { startDate: 'desc' } }),
      prisma.announcement.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'desc' } }),
      prisma.cmsCategory.findMany({ where: { deletedAt: null } }),
    ]);
    return sendSuccess(res, { pages, posts, faqs, campaigns, announcements, categories });
  } catch (err) {
    return next(err);
  }
});

router.post('/posts', authenticate, requireRole(RoleName.SUPER_ADMIN), validateBody(cmsPostSchema), async (req, res, next) => {
  try {
    const created = await createOrUpdateCmsPost(req.user!.id, req.body);
    return sendSuccess(res, created, 'CMS post created', 201);
  } catch (err) {
    return next(err);
  }
});

router.patch('/posts/:id', authenticate, requireRole(RoleName.SUPER_ADMIN), async (req, res, next) => {
  try {
    const updated = await createOrUpdateCmsPost(req.user!.id, req.body, req.params.id);
    return sendSuccess(res, updated, 'CMS post updated');
  } catch (err) {
    return next(err);
  }
});

router.delete('/posts/:id', authenticate, requireRole(RoleName.SUPER_ADMIN), async (req, res, next) => {
  try {
    await prisma.cmsPost.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), status: 'ARCHIVED' } });
    return sendSuccess(res, null, 'CMS post archived');
  } catch (err) {
    return next(err);
  }
});

router.post('/pages', authenticate, requireRole(RoleName.SUPER_ADMIN), validateBody(cmsPageSchema), async (req, res, next) => {
  try {
    const page = await upsertCmsPage(req.user!.id, req.body);
    return sendSuccess(res, page, 'CMS page saved', 201);
  } catch (err) {
    return next(err);
  }
});

router.patch('/pages/:id', authenticate, requireRole(RoleName.SUPER_ADMIN), async (req, res, next) => {
  try {
    const page = await upsertCmsPage(req.user!.id, req.body, req.params.id);
    return sendSuccess(res, page, 'CMS page updated');
  } catch (err) {
    return next(err);
  }
});

router.post('/faqs', authenticate, requireRole(RoleName.SUPER_ADMIN), validateBody(faqSchema), async (req, res, next) => {
  try {
    const faq = await prisma.faq.create({
      data: {
        question: sanitizeText(req.body.question),
        answer: sanitizeText(req.body.answer),
        category: sanitizeText(req.body.category),
        displayOrder: req.body.displayOrder,
        status: req.body.status,
      },
    });
    return sendSuccess(res, faq, 'FAQ created', 201);
  } catch (err) {
    return next(err);
  }
});

router.patch('/faqs/:id', authenticate, requireRole(RoleName.SUPER_ADMIN), async (req, res, next) => {
  try {
    const faq = await prisma.faq.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.question ? { question: sanitizeText(req.body.question) } : {}),
        ...(req.body.answer ? { answer: sanitizeText(req.body.answer) } : {}),
        ...(req.body.category ? { category: sanitizeText(req.body.category) } : {}),
        ...(req.body.status ? { status: req.body.status } : {}),
      },
    });
    return sendSuccess(res, faq, 'FAQ updated');
  } catch (err) {
    return next(err);
  }
});

router.delete('/faqs/:id', authenticate, requireRole(RoleName.SUPER_ADMIN), async (req, res, next) => {
  try {
    await prisma.faq.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), status: 'ARCHIVED' } });
    return sendSuccess(res, null, 'FAQ archived');
  } catch (err) {
    return next(err);
  }
});

router.post('/campaigns', authenticate, requireRole(RoleName.SUPER_ADMIN), validateBody(campaignSchema), async (req, res, next) => {
  try {
    const slug =
      req.body.slug ||
      req.body.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.random().toString(36).slice(2, 6);
    const campaign = await prisma.awarenessCampaign.create({
      data: {
        createdById: req.user!.id,
        slug,
        title: sanitizeText(req.body.title),
        summary: sanitizeText(req.body.summary),
        content: sanitizeText(req.body.content),
        location: req.body.location ? sanitizeText(req.body.location) : null,
        startDate: new Date(req.body.startDate),
        endDate: new Date(req.body.endDate),
        status: req.body.status,
      },
    });
    return sendSuccess(res, campaign, 'Awareness campaign created', 201);
  } catch (err) {
    return next(err);
  }
});

router.patch('/campaigns/:id', authenticate, requireRole(RoleName.SUPER_ADMIN), async (req, res, next) => {
  try {
    const updated = await prisma.awarenessCampaign.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.title ? { title: sanitizeText(req.body.title) } : {}),
        ...(req.body.summary ? { summary: sanitizeText(req.body.summary) } : {}),
        ...(req.body.content ? { content: sanitizeText(req.body.content) } : {}),
        ...(req.body.location !== undefined ? { location: req.body.location } : {}),
        ...(req.body.status ? { status: req.body.status } : {}),
      },
    });
    return sendSuccess(res, updated, 'Campaign updated');
  } catch (err) {
    return next(err);
  }
});

router.delete('/campaigns/:id', authenticate, requireRole(RoleName.SUPER_ADMIN), async (req, res, next) => {
  try {
    await prisma.awarenessCampaign.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), status: 'ARCHIVED' } });
    return sendSuccess(res, null, 'Campaign archived');
  } catch (err) {
    return next(err);
  }
});

router.post('/announcements', authenticate, requireRole(RoleName.SUPER_ADMIN), validateBody(announcementSchema), async (req, res, next) => {
  try {
    const ann = await prisma.announcement.create({
      data: {
        createdById: req.user!.id,
        title: sanitizeText(req.body.title),
        content: sanitizeText(req.body.content),
        targetRole: req.body.targetRole || null,
        isGlobal: req.body.isGlobal,
        status: req.body.status,
        publishedAt: req.body.status === 'PUBLISHED' ? new Date() : null,
      },
    });
    return sendSuccess(res, ann, 'Announcement created', 201);
  } catch (err) {
    return next(err);
  }
});

export default router;
