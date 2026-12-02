import { ContentStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { sanitizeText } from '../utils/sanitize';

function makeSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Math.random().toString(36).substring(2, 6)
  );
}

export async function getPublicCmsBundle() {
  const [pages, posts, faqs, campaigns, announcements, organCategories, settings] = await Promise.all([
    prisma.cmsPage.findMany({ where: { status: ContentStatus.PUBLISHED, deletedAt: null } }),
    prisma.cmsPost.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        deletedAt: null,
        OR: [{ scheduledFor: null }, { scheduledFor: { lte: new Date() } }],
      },
      include: { category: true, author: { select: { fullName: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.faq.findMany({
      where: { status: ContentStatus.PUBLISHED, deletedAt: null },
      orderBy: { displayOrder: 'asc' },
    }),
    prisma.awarenessCampaign.findMany({
      where: { status: ContentStatus.PUBLISHED, deletedAt: null },
      orderBy: { startDate: 'desc' },
    }),
    prisma.announcement.findMany({
      where: { status: 'PUBLISHED', isGlobal: true, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    prisma.organCategory.findMany({
      where: { status: 'ACTIVE', deletedAt: null },
      orderBy: { displayOrder: 'asc' },
    }),
    prisma.systemSetting.findMany({ where: { isPublic: true } }),
  ]);

  const settingsMap: Record<string, string> = {};
  settings.forEach((s) => {
    settingsMap[s.key] = s.value;
  });

  return { pages, posts, faqs, campaigns, announcements, organCategories, settings: settingsMap };
}

export async function createOrUpdateCmsPost(authorId: string, input: any, id?: string) {
  const data = {
    title: sanitizeText(input.title),
    slug: input.slug ? sanitizeText(input.slug) : makeSlug(input.title),
    excerpt: sanitizeText(input.excerpt),
    content: sanitizeText(input.content),
    postType: input.postType || 'ARTICLE',
    categoryId: input.categoryId || null,
    seoTitle: input.seoTitle ? sanitizeText(input.seoTitle) : null,
    seoDescription: input.seoDescription ? sanitizeText(input.seoDescription) : null,
    scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null,
    publishedAt: input.status === ContentStatus.PUBLISHED ? new Date() : null,
    status: input.status || ContentStatus.PUBLISHED,
    authorId,
  };

  if (id) {
    return prisma.cmsPost.update({
      where: { id },
      data: {
        ...data,
        version: { increment: 1 },
      },
    });
  }

  return prisma.cmsPost.create({ data });
}

export async function upsertCmsPage(authorId: string, input: any, id?: string) {
  if (id) {
    return prisma.cmsPage.update({
      where: { id },
      data: {
        slug: sanitizeText(input.slug),
        title: sanitizeText(input.title),
        subtitle: input.subtitle ? sanitizeText(input.subtitle) : null,
        content: sanitizeText(input.content),
        seoTitle: input.seoTitle ? sanitizeText(input.seoTitle) : null,
        seoDescription: input.seoDescription ? sanitizeText(input.seoDescription) : null,
        revisionNotes: input.revisionNotes ? sanitizeText(input.revisionNotes) : null,
        status: input.status,
        version: { increment: 1 },
        authorId,
      },
    });
  }

  return prisma.cmsPage.upsert({
    where: { slug: sanitizeText(input.slug) },
    update: {
      title: sanitizeText(input.title),
      subtitle: input.subtitle ? sanitizeText(input.subtitle) : null,
      content: sanitizeText(input.content),
      seoTitle: input.seoTitle ? sanitizeText(input.seoTitle) : null,
      seoDescription: input.seoDescription ? sanitizeText(input.seoDescription) : null,
      revisionNotes: input.revisionNotes ? sanitizeText(input.revisionNotes) : null,
      status: input.status,
      version: { increment: 1 },
      authorId,
    },
    create: {
      slug: sanitizeText(input.slug),
      title: sanitizeText(input.title),
      subtitle: input.subtitle ? sanitizeText(input.subtitle) : null,
      content: sanitizeText(input.content),
      seoTitle: input.seoTitle ? sanitizeText(input.seoTitle) : null,
      seoDescription: input.seoDescription ? sanitizeText(input.seoDescription) : null,
      revisionNotes: input.revisionNotes ? sanitizeText(input.revisionNotes) : null,
      status: input.status || ContentStatus.PUBLISHED,
      publishedAt: new Date(),
      authorId,
    },
  });
}
