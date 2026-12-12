import { BadRequestException, Injectable } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import { basename, join } from 'node:path';

import { MailService } from '../mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { uploadsPath } from '../uploads-path';
import { navigation } from './cms.seed';
import { NavLink } from './cms.types';

const NON_EDITABLE_PAGE_SLUGS = new Set(['dostepnosc', 'konto']);

type Translation = {
  language: string;
  label?: string | null;
  title?: string | null;
  body?: string | null;
  shortBody?: string | null;
  longBody?: string | null;
  eyebrow?: string | null;
  description?: string | null;
  name?: string | null;
  longDescription?: string | null;
  properties?: unknown;
  linkLabel?: string | null;
  linkUrl?: string | null;
  buttons?: unknown;
};

interface SessionTokenPayload {
  sub?: string;
  username?: string;
  email?: string;
  role?: string;
  scopes?: string[];
  exp?: number;
}
type CmsTagDto = {
  slug: string;
  label: string;
  group?: string | null;
};
type DbMenuItem = {
  id: number;
  parentId: number | null;
  area: 'MAIN' | 'UTILITY';
  label: string;
  path: string;
  icon: string;
  featured: boolean;
  position: number;
  translations: Translation[];
};
type AssetInput = {
  id?: number;
  folderId?: number | null;
  folderSlug?: string | null;
  name?: string;
  src?: string;
  alt?: string | null;
  kind?: 'IMAGE' | 'VIDEO';
};
type ContactMessageInput = {
  email?: string;
  title?: string;
  topic?: string;
  message?: string;
};

@Injectable()
export class CmsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  async sendContactMessage(body: unknown) {
    const input = body as ContactMessageInput;
    const email = input.email?.trim();
    const title = input.title?.trim();
    const topic = input.topic?.trim() || 'zapytanie';
    const message = input.message?.trim();

    if (!title || !message) {
      throw new BadRequestException('Tytuł i treść wiadomości są wymagane.');
    }

    await this.mail.send({
        to: process.env.CONTACT_MAIL_TO ?? 'formularz@krolicza-nora.com.pl',
      replyTo: email,
      subject: `[Królicza Nora] ${topic}: ${title}`,
      text: [
        `Temat: ${topic}`,
        `Tytuł: ${title}`,
        email ? `E-mail nadawcy: ${email}` : 'E-mail nadawcy: użytkownik zalogowany',
        '',
        message,
      ].join('\n'),
      html: [
        `<p><strong>Temat:</strong> ${this.escapeHtml(topic)}</p>`,
        `<p><strong>Tytuł:</strong> ${this.escapeHtml(title)}</p>`,
        `<p><strong>E-mail nadawcy:</strong> ${email ? this.escapeHtml(email) : 'użytkownik zalogowany'}</p>`,
        `<p>${this.escapeHtml(message).replace(/\n/g, '<br>')}</p>`,
      ].join(''),
    });

    return { ok: true };
  }

  async getNavigation(language: string) {
    return this.withFallback(async () => {
      const items = await this.prisma.cmsMenuItem.findMany({
        where: { isVisible: true },
        include: { translations: true },
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
      });

      if (!items.length) {
        throw new Error('CMS navigation is empty');
      }

      return {
        main: this.buildMenuTree(items.filter((item) => item.area === 'MAIN'), language),
        utility: this.buildMenuTree(items.filter((item) => item.area === 'UTILITY'), language),
      };
    }, () => this.fallbackNavigation(language));
  }

  async getHomePage(language: string) {
    return this.getPublicPage('home', language);
  }

  async getPublicPage(slug: string, language: string) {
    return this.withFallback(async () => {
      const page = await this.findPage(slug, language);
      const rightBlock = page.sections.find((section) => this.sectionArea(section.area) === 'RIGHT');

      if (!page.isPublished) {
        throw new Error(`CMS page ${slug} is not published`);
      }

      return {
        slug: page.slug,
        template: page.template,
        slideshowEnabled: Boolean(page.slideshowEnabled),
        slideshowIntervalSeconds: Math.max(0, Number(page.slideshowIntervalSeconds ?? 10)),
        recommendedProductsIntervalSeconds: Math.max(0, Number(page.recommendedProductsIntervalSeconds ?? 3)),
        slideshow: this.localizeSlideshow(page.slideshow, language),
        eyebrow: page.translation.eyebrow ?? '',
        title: page.translation.title,
        body: page.translation.body ?? '',
        tags: this.mapCmsTags(page.tags),
        main: this.localizeMainBlock(page),
        rightBlock: rightBlock ? this.localizeSection(rightBlock, language) : null,
        sections: page.sections
          .filter((section) => this.sectionArea(section.area) !== 'RIGHT')
          .map((section) => this.localizeSection(section, language)),
      };
    }, () => ({
      slug,
      template: 'site',
      slideshowEnabled: false,
      slideshowIntervalSeconds: 10,
      recommendedProductsIntervalSeconds: 3,
      slideshow: [],
      eyebrow: '',
      title: slug,
      body: '',
      main: {
        body: '',
        buttons: [],
        image: null,
        imageDescription: null,
        imageAlign: 'top',
        imageSizeMode: 'width',
        imageMaxSize: null,
        buttonsAlign: 'left',
      },
      rightBlock: null,
      sections: [],
      tags: [],
    }));
  }

  async getBlog(language: string, canSeeDrafts = false) {
    return this.withFallback(async () => {
      const [blog, articles] = await Promise.all([
        this.findPage('blog', language),
        this.prisma.cmsPage.findMany({
          where: { template: 'article', ...(canSeeDrafts ? {} : { isPublished: true }) },
          include: { translations: true, tags: { include: { tag: true } } },
          orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
        }),
      ]);
      const rightBlock = blog.sections.find((section) => this.sectionArea(section.area) === 'RIGHT');

      return {
        eyebrow: blog.translation.eyebrow ?? 'Blog',
        title: blog.translation.title,
        body: blog.translation.body ?? '',
        tags: this.mapCmsTags(blog.tags),
        main: this.localizeMainBlock(blog),
        rightBlock: rightBlock ? this.localizeSection(rightBlock, language) : null,
        sections: blog.sections
          .filter((section) => this.sectionArea(section.area) !== 'RIGHT')
          .map((section) => this.localizeSection(section, language)),
        articles: articles.map((article) => {
          const translation = this.pickTranslation(article.translations, language);
          return {
            slug: article.slug,
            eyebrow: translation?.eyebrow ?? '',
            title: translation?.title ?? article.slug,
            excerpt: translation?.shortBody ?? translation?.body ?? '',
            image: article.shortImageSrc ? { src: this.publicAssetSrc(article.shortImageSrc), alt: article.shortImageAlt ?? translation?.title ?? article.slug, description: article.shortImageDescription ?? null, focusX: article.shortImageFocusX ?? 50, focusY: article.shortImageFocusY ?? 50 } : null,
            imagePosition: article.shortImagePosition.toLowerCase(),
            imageSizeMode: article.shortImageSizeMode.toLowerCase(),
            imageMaxSize: article.shortImageMaxSize,
            tags: this.mapCmsTags(article.tags),
            updatedAt: article.updatedAt,
            publishedAt: article.publishedAt ?? article.createdAt,
            author: article.author ?? null,
            isPublished: article.isPublished,
            facebookPermalink: article.facebookPermalink ?? null,
          };
        }),
      };
    }, () => ({
      eyebrow: 'Blog',
      title: this.isEnglish(language) ? 'Articles' : 'Artykuły',
      body: '',
      tags: [],
      main: {
        body: '',
        buttons: [],
        image: null,
        imageDescription: null,
        imageAlign: 'top',
        imageSizeMode: 'width',
        imageMaxSize: null,
        buttonsAlign: 'left',
      },
      rightBlock: null,
      sections: [],
      articles: [],
    }));
  }

  async getArticle(slug: string, language: string, _username = '', authorization = '', canSeeDrafts = false) {
    return this.withFallback(async () => {
      const session = authorization ? this.verifySessionToken(authorization) : null;
      const viewerUserId = session?.sub?.trim() ?? '';
      const article = await this.prisma.cmsPage.findFirst({
        where: { slug, template: 'article', ...(canSeeDrafts ? {} : { isPublished: true }) },
        include: {
          translations: true,
          sections: {
            include: { translations: true, media: { include: { asset: true }, orderBy: { position: 'asc' } } },
            orderBy: [{ position: 'asc' }, { id: 'asc' }],
          },
          comments: {
            where: { isHidden: false },
            include: { votes: true },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
          ratings: true,
          tags: { include: { tag: true } },
        },
      });

      if (!article) {
        throw new Error(`Published article ${slug} not found`);
      }

      const translation = this.pickTranslation(article.translations, language);
      const ratingValues = article.ratings.map((rating) => rating.value);
      const userRating = viewerUserId
        ? article.ratings.find((rating) => rating.userId === viewerUserId)?.value ?? null
        : null;
      const rightBlock = article.sections.find((section) => this.sectionArea(section.area) === 'RIGHT');
      const mainBlock = this.localizeMainBlock({
        ...article,
        translation,
        mainImageSrc: article.mainImageSrc,
        mainImageAlt: article.mainImageAlt,
        mainImageDescription: article.mainImageDescription,
        mainImageAlign: article.mainImageAlign,
        mainImageSizeMode: article.mainImageSizeMode,
        mainImageMaxSize: article.mainImageMaxSize,
      });

      return {
        slug: article.slug,
        eyebrow: translation?.eyebrow ?? '',
        title: translation?.title ?? article.slug,
        body: translation?.longBody ?? translation?.body ?? '',
        isPublished: article.isPublished,
        facebookPermalink: article.facebookPermalink ?? null,
        tags: this.mapCmsTags(article.tags),
        main: mainBlock,
        rightBlock: rightBlock ? this.localizeSection(rightBlock, language) : null,
        updatedAt: article.updatedAt,
        publishedAt: (article.publishedAt ?? article.createdAt) as Date | null,
        author: article.author ?? null,
        sections: article.sections
          .filter((section) => this.sectionArea(section.area) !== 'RIGHT')
          .map((section) => this.localizeSection(section, language)),
        comments: this.buildArticleCommentTree(article.comments, viewerUserId),
        rating: {
          average: ratingValues.length ? ratingValues.reduce((sum, value) => sum + value, 0) / ratingValues.length : 0,
          count: ratingValues.length,
          userValue: userRating,
        },
      };
    }, () => ({
      slug,
      publishedAt: null,
      author: null,
      eyebrow: 'Blog',
      title: this.isEnglish(language) ? 'Article unavailable' : 'Artykuł niedostępny',
      body: '',
      isPublished: false,
      facebookPermalink: null,
      main: {
        body: '',
        buttons: [],
        image: null,
        imageDescription: null,
        imageAlign: 'top',
        imageSizeMode: 'width',
        imageMaxSize: null,
        buttonsAlign: 'left',
      },
      rightBlock: null,
      updatedAt: new Date(0),
      sections: [],
      tags: [],
      comments: [],
      rating: { average: 0, count: 0, userValue: null },
    }));
  }

  async createArticleComment(slug: string, body: unknown, authorization = '') {
    const data = body as any;
    const user = await this.requireUser(String(data.username ?? ''), authorization);
    const article = await this.requireArticle(slug);
    const commentBody = String(data.body ?? '').trim();

    if (!commentBody) {
      throw new Error('Comment body is required');
    }

    if (commentBody.length > 2000) {
      throw new Error('Comment body is too long');
    }

    const parentId = data.parentId === null || data.parentId === undefined ? null : Number(data.parentId);

    if (parentId) {
      const parent = await this.prisma.articleComment.findFirst({
        where: { id: parentId, articleId: article.id, isHidden: false },
      });

      if (!parent) {
        throw new Error('Parent comment not found');
      }
    }

    const comment = await this.prisma.articleComment.create({
      data: {
        articleId: article.id,
        userId: user.id,
        author: user.username || user.email,
        parentId,
        body: commentBody,
        status: 'APPROVED',
      },
    });

    return { ok: true, id: comment.id, status: comment.status };
  }

  async rateArticle(slug: string, body: unknown, authorization = '') {
    const data = body as any;
    const user = await this.requireUser(String(data.username ?? ''), authorization);
    const article = await this.requireArticle(slug);
    const value = Number(data.value);

    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new Error('Rating must be an integer from 1 to 5');
    }

    await this.prisma.articleRating.upsert({
      where: { articleId_userId: { articleId: article.id, userId: user.id } },
      update: { value },
      create: { articleId: article.id, userId: user.id, value },
    });

    const ratings = await this.prisma.articleRating.findMany({ where: { articleId: article.id } });
    const values = ratings.map((rating) => rating.value);

    return {
      ok: true,
      value,
      rating: {
        average: values.length ? values.reduce((sum, ratingValue) => sum + ratingValue, 0) / values.length : 0,
        count: values.length,
        userValue: value,
      },
    };
  }

  async voteArticleComment(id: number, body: unknown, authorization = '') {
    const data = body as any;
    const user = await this.requireUser(String(data.username ?? ''), authorization);
    const value = Number(data.value);

    if (![1, -1].includes(value)) {
      throw new Error('Comment vote must be 1 or -1');
    }

    const comment = await this.prisma.articleComment.findFirst({ where: { id, isHidden: false } });
    if (!comment) {
      throw new Error('Comment not found');
    }

    const existingVote = await this.prisma.articleCommentVote.findUnique({
      where: { commentId_userId: { commentId: id, userId: user.id } },
    });
    const nextUserVote = existingVote?.value === value ? null : value;

    if (nextUserVote === null) {
      await this.prisma.articleCommentVote.delete({
        where: { commentId_userId: { commentId: id, userId: user.id } },
      });
    } else {
      await this.prisma.articleCommentVote.upsert({
        where: { commentId_userId: { commentId: id, userId: user.id } },
        update: { value },
        create: { commentId: id, userId: user.id, value },
      });
    }

    const votes = await this.prisma.articleCommentVote.findMany({ where: { commentId: id } });

    return {
      ok: true,
      id,
      upVotes: votes.filter((vote) => vote.value > 0).length,
      downVotes: votes.filter((vote) => vote.value < 0).length,
      userVote: nextUserVote,
    };
  }

  async deleteArticleCommentForUser(id: number, body: unknown, authorization = '') {
    const data = body as any;
    const user = await this.requireUser(String(data.username ?? ''), authorization);
    const comment = await this.prisma.articleComment.findUnique({ where: { id } });

    if (!comment) {
      throw new Error('Comment not found');
    }

    if (comment.userId !== user.id && user.role !== 'ADMIN') {
      throw new Error('Only the author or admin can delete this comment');
    }

    await this.prisma.articleComment.delete({ where: { id } });
    return { ok: true, id };
  }

  async getAdoptions(language: string) {
    return this.withFallback(async () => {
      const prisma = this.prisma as any;
      const [listings, regions] = await Promise.all([
        prisma.adoptionListing.findMany({
        where: { isPublished: true },
        include: {
          rabbits: {
            include: {
              diseases: { include: { disease: true } },
              media: { include: { asset: true }, orderBy: [{ position: 'asc' }, { id: 'asc' }] },
            },
            orderBy: [{ position: 'asc' }, { id: 'asc' }],
          },
          updates: { include: { asset: true }, orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }] },
        },
          orderBy: [{ position: 'asc' }, { updatedAt: 'desc' }, { id: 'desc' }],
        }),
        prisma.region.findMany({ orderBy: [{ position: 'asc' }, { label: 'asc' }] }),
      ]);

      return {
        eyebrow: 'Adopcje',
        title: this.isEnglish(language) ? 'Rabbits looking for homes' : 'Króliczki do adopcji',
        body: this.isEnglish(language)
          ? 'Adoption announcements can include one rabbit or bonded groups looking for one home.'
          : 'Ogłoszenie adopcyjne może zawierać jednego królika albo kilka królików szukających wspólnego domu.',
        regions: regions.map((region: any) => ({ slug: region.slug, label: region.label, position: region.position })),
        listings: listings.map((listing: any) => this.mapAdoptionListing(listing, false)),
      };
    }, () => ({
      eyebrow: 'Adopcje',
      title: this.isEnglish(language) ? 'Rabbits looking for homes' : 'Króliczki do adopcji',
      body: '',
      regions: this.fallbackAdoptionRegions(),
      listings: this.fallbackAdoptions(),
    }));
  }

  async getOrganizations() {
    return this.withFallback(async () => {
      const organizations = await (this.prisma as any).animalOrganization.findMany({
        where: { isVisible: true },
        orderBy: [{ position: 'asc' }, { name: 'asc' }],
      });

      return organizations.map((organization: any) => this.mapOrganization(organization));
    }, () => []);
  }

  async getAdoption(slug: string, language: string) {
    return this.withFallback(async () => {
      const prisma = this.prisma as any;
      const listing = await prisma.adoptionListing.findFirst({
        where: { slug, isPublished: true },
        include: {
          rabbits: {
            include: {
              diseases: { include: { disease: true } },
              media: { include: { asset: true }, orderBy: [{ position: 'asc' }, { id: 'asc' }] },
            },
            orderBy: [{ position: 'asc' }, { id: 'asc' }],
          },
          updates: { include: { asset: true }, orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }] },
        },
      });

      if (!listing) {
        throw new Error(`Adoption listing ${slug} not found`);
      }

      return this.mapAdoptionListing(listing, true);
    }, () => this.fallbackAdoptions().find((listing) => listing.slug === slug) ?? this.fallbackAdoptions()[0]);
  }

  async createAdoptionListing(body: unknown) {
    const data = body as any;
    const title = String(data.title ?? '').trim();
    const slug = String(data.slug ?? '').trim() || this.slugify(title);

    if (!slug || !title) {
      throw new Error('Adoption listing title is required');
    }

    return this.updateAdoptionListing(slug, { ...data, slug, title });
  }

  async updateAdoptionListing(slug: string, body: unknown) {
    const data = body as any;
    const cleanSlug = String(data.slug ?? slug).trim() || slug;
    const title = String(data.title ?? '').trim() || cleanSlug;
    const rabbits = Array.isArray(data.rabbits) ? data.rabbits : [];

    if (!cleanSlug || !title) {
      throw new Error('Adoption listing title is required');
    }

    const section = this.adoptionSection(data.section);
    const registryFields = {
      section,
      availableFrom: this.nullableDate(data.availableFrom),
      availabilityNote: String(data.availabilityNote ?? '').trim() || null,
      adoptedAt: this.nullableDate(data.adoptedAt),
      adoptedNote: String(data.adoptedNote ?? '').trim() || null,
      facebookUrl: String(data.facebookUrl ?? '').trim() || null,
    };

    const listing = await (this.prisma as any).adoptionListing.upsert({
      where: { slug },
      update: {
        slug: cleanSlug,
        title,
        organization: String(data.organization ?? '').trim() || 'Fundacja Króliczej Nory',
        location: String(data.location ?? '').trim() || null,
        ...(String(data.regionSlug ?? '').trim()
          ? { region: { connect: { slug: String(data.regionSlug ?? '').trim() } } }
          : {}),
        contactEmail: String(data.contactEmail ?? '').trim() || null,
        contactPhone: String(data.contactPhone ?? '').trim() || null,
        isPublished: data.isPublished ?? true,
        position: Number(data.position ?? 0),
        ...registryFields,
      },
      create: {
        slug: cleanSlug,
        title,
        organization: String(data.organization ?? '').trim() || 'Fundacja Króliczej Nory',
        location: String(data.location ?? '').trim() || null,
        ...(String(data.regionSlug ?? '').trim()
          ? { region: { connect: { slug: String(data.regionSlug ?? '').trim() } } }
          : {}),
        contactEmail: String(data.contactEmail ?? '').trim() || null,
        contactPhone: String(data.contactPhone ?? '').trim() || null,
        isPublished: data.isPublished ?? true,
        position: Number(data.position ?? 0),
        ...registryFields,
      },
    });

    const existingRabbits: Array<{
      id: number;
      carerUserId: string | null;
      registerAnimalId: string | null;
      status: string;
    }> = await (this.prisma as any).adoptionRabbit.findMany({
      where: { listingId: listing.id },
      select: { id: true, carerUserId: true, registerAnimalId: true, status: true },
    });
    const existingById = new Map(existingRabbits.map((entry) => [entry.id, entry]));
    const defaultOwnerOrg = await (this.prisma as any).animalOrganization?.findUnique({
      where: { slug: 'fundacja-kroliczej-nory' },
      select: { id: true },
    });
    const defaultOwnerOrganizationId: number | null = defaultOwnerOrg?.id ?? null;
    const retainedIds = new Set<number>();

    for (const [position, rabbit] of rabbits.entries()) {
      const name = String(rabbit.name ?? '').trim();
      if (!name) continue;

      const rabbitFields = {
        listingId: listing.id,
        name,
        birthDate: rabbit.birthDate ? new Date(rabbit.birthDate) : null,
        sex: String(rabbit.sex ?? 'UNKNOWN').toUpperCase(),
        homeType: String(rabbit.homeType ?? rabbit.homeTypes?.[0] ?? 'PERMANENT').toUpperCase() === 'TEMPORARY'
          ? 'TEMPORARY'
          : 'PERMANENT',
        seekingSince: rabbit.seekingSince ? new Date(rabbit.seekingSince) : new Date(),
        isVaccinated: Boolean(rabbit.isVaccinated),
        isCastrated: Boolean(rabbit.isCastrated),
        description: rabbit.description ?? null,
        story: String(rabbit.story ?? '').trim() || null,
        traits: this.traitList(rabbit.traits),
        funFacts: String(rabbit.funFacts ?? '').trim() || null,
        favoriteTreat: String(rabbit.favoriteTreat ?? '').trim() || null,
        position,
      };

      const incomingId = Number(rabbit.id);
      const savedRabbit = Number.isInteger(incomingId) && existingById.has(incomingId)
        ? await (this.prisma as any).adoptionRabbit.update({
            where: { id: incomingId },
            data: rabbitFields,
          })
        : await (this.prisma as any).adoptionRabbit.create({
            data: {
              ...rabbitFields,
              ownerOrganizationId: rabbit.ownerOrganizationId !== undefined
                ? (rabbit.ownerOrganizationId === null ? null : Number(rabbit.ownerOrganizationId))
                : defaultOwnerOrganizationId,
            },
          });

      retainedIds.add(savedRabbit.id);

      await (this.prisma as any).adoptionRabbitDisease.deleteMany({ where: { rabbitId: savedRabbit.id } });
      const diseaseSlugs = Array.isArray(rabbit.diseaseSlugs)
        ? rabbit.diseaseSlugs
        : Array.isArray(rabbit.diseases)
          ? rabbit.diseases.map((disease: any) => disease.slug ?? disease)
          : [];

      for (const diseaseSlug of diseaseSlugs.map(String).filter(Boolean)) {
        const disease = await (this.prisma as any).rabbitDisease.findUnique({ where: { slug: diseaseSlug } });
        if (disease) {
          await (this.prisma as any).adoptionRabbitDisease.create({ data: { rabbitId: savedRabbit.id, diseaseId: disease.id } });
        }
      }

      await (this.prisma as any).adoptionRabbitMedia.deleteMany({ where: { rabbitId: savedRabbit.id } });
      const images = Array.isArray(rabbit.images) ? rabbit.images : [];
      for (const [imagePosition, image] of images.entries()) {
        if (!image?.src && !image?.assetId) continue;
        const asset = await this.ensureAsset({
          id: image.assetId,
          name: image.name ?? image.alt ?? image.src,
          src: image.src,
          alt: image.alt ?? image.name ?? name,
          kind: image.kind ?? 'IMAGE',
          folderId: image.folderId ?? null,
          folderSlug: image.folderSlug ?? null,
        });
        await (this.prisma as any).adoptionRabbitMedia.create({
          data: {
            rabbitId: savedRabbit.id,
            assetId: asset.id,
            alt: image.alt ?? asset.alt ?? name,
            position: imagePosition,
            focusX: this.focusPercent(image.focusX),
            focusY: this.focusPercent(image.focusY),
          },
        });
      }
    }

    // Keep the rabbits' lifecycle status in step with the registry tab.
    if (section === 'ADOPTED') {
      await (this.prisma as any).adoptionRabbit.updateMany({
        where: { listingId: listing.id, status: { notIn: ['ADOPTED', 'DECEASED'] } },
        data: { status: 'ADOPTED' },
      });
    } else if (section === 'ADOPTION' || section === 'OUTSIDE') {
      await (this.prisma as any).adoptionRabbit.updateMany({
        where: { listingId: listing.id, status: { in: ['ADOPTED', 'DRAFT'] } },
        data: { status: 'AVAILABLE' },
      });
    }

    if (Array.isArray(data.updates)) {
      await (this.prisma as any).adoptionListingUpdate.deleteMany({ where: { listingId: listing.id } });
      for (const update of data.updates) {
        const updateBody = String(update?.body ?? '').trim();
        if (!updateBody) continue;
        const image = update.image;
        const asset = image?.src || image?.assetId
          ? await this.ensureAsset({
              id: image.assetId,
              name: image.name ?? image.alt ?? image.src,
              src: image.src,
              alt: image.alt ?? image.name ?? title,
              kind: image.kind ?? 'IMAGE',
              folderId: image.folderId ?? null,
              folderSlug: image.folderSlug ?? null,
            })
          : null;
        await (this.prisma as any).adoptionListingUpdate.create({
          data: {
            listingId: listing.id,
            publishedAt: this.optionalDate(update.publishedAt),
            body: updateBody,
            assetId: asset?.id ?? null,
            focusX: this.focusPercent(image?.focusX),
            focusY: this.focusPercent(image?.focusY),
          },
        });
      }
    }

    const removedRabbits = existingRabbits.filter((entry) => !retainedIds.has(entry.id));
    for (const removed of removedRabbits) {
      const canDelete = !removed.carerUserId && !removed.registerAnimalId && ['DRAFT', 'AVAILABLE'].includes(removed.status);
      if (canDelete) {
        await (this.prisma as any).adoptionRabbit.delete({ where: { id: removed.id } });
      } else {
        await (this.prisma as any).adoptionRabbit.update({ where: { id: removed.id }, data: { listingId: null } });
      }
    }

    const saved = await (this.prisma as any).adoptionListing.findUnique({
      where: { slug: cleanSlug },
      include: {
        rabbits: {
          include: {
            diseases: { include: { disease: true } },
            media: { include: { asset: true }, orderBy: [{ position: 'asc' }, { id: 'asc' }] },
          },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        },
        updates: { include: { asset: true }, orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }] },
      },
    });

    return { ok: true, adoption: this.mapAdoptionListing(saved, true) };
  }

  async deleteAdoptionListing(slug: string) {
    const listing = await (this.prisma as any).adoptionListing.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (listing) {
      await (this.prisma as any).adoptionRabbit.deleteMany({
        where: {
          listingId: listing.id,
          carerUserId: null,
          registerAnimalId: null,
          status: { in: ['DRAFT', 'AVAILABLE'] },
        },
      });
      await (this.prisma as any).adoptionListing.delete({ where: { id: listing.id } });
    }
    return { ok: true, slug };
  }

  async createOrganization(body: unknown) {
    const data = this.prepareOrganizationData(body);
    if (!data.slug || !data.name) {
      throw new Error('Organization name and slug are required.');
    }

    const saved = await (this.prisma as any).animalOrganization.upsert({
      where: { slug: data.slug },
      update: data,
      create: data,
    });

    return { ok: true, organization: this.mapOrganization(saved) };
  }

  async updateOrganization(slug: string, body: unknown) {
    const data = this.prepareOrganizationData(body, slug);
    const saved = await (this.prisma as any).animalOrganization.update({
      where: { slug },
      data,
    });

    return { ok: true, organization: this.mapOrganization(saved) };
  }

  async deleteOrganization(slug: string) {
    await (this.prisma as any).animalOrganization.delete({ where: { slug } });
    return { ok: true, slug };
  }
  async getSystemHealthSummary() {
    let database: 'ok' | 'error' = 'ok';
    let publishedArticles = 0;
    let draftArticles = 0;
    let adoptionListings = 0;
    let pendingPetitionMails = 0;
    let failedPetitionMails = 0;
    let oldestPendingMailMinutes: number | null = null;

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      const [pubCount, draftCount, adoptionsCount, pendingCount, failedCount, oldestPending] = await Promise.all([
        this.prisma.cmsPage.count({ where: { template: 'article', isPublished: true } }),
        this.prisma.cmsPage.count({ where: { template: 'article', isPublished: false } }),
        this.prisma.adoptionListing.count({ where: { isPublished: true } }),
        this.prisma.petitionMailOutbox.count({ where: { status: 'PENDING' } }),
        this.prisma.petitionMailOutbox.count({ where: { status: 'FAILED' } }),
        this.prisma.petitionMailOutbox.findFirst({
          where: { status: 'PENDING' },
          orderBy: { createdAt: 'asc' },
          select: { createdAt: true },
        }),
      ]);
      publishedArticles = pubCount;
      draftArticles = draftCount;
      adoptionListings = adoptionsCount;
      pendingPetitionMails = pendingCount;
      failedPetitionMails = failedCount;
      if (oldestPending?.createdAt) {
        oldestPendingMailMinutes = Math.max(0, Math.round((Date.now() - oldestPending.createdAt.getTime()) / 60_000));
      }
    } catch {
      database = 'error';
    }

    const mem = process.memoryUsage();
    return {
      service: 'content-api',
      status: database === 'ok' ? 'ok' : 'degraded',
      database,
      uptimeSeconds: Math.floor(process.uptime()),
      memoryRssMb: Math.round(mem.rss / (1024 * 1024)),
      counts: {
        publishedArticles,
        draftArticles,
        adoptionListings,
      },
      petitionMailOutbox: {
        pending: pendingPetitionMails,
        failed: failedPetitionMails,
        oldestPendingMinutes: oldestPendingMailMinutes,
      },
      timestamp: new Date().toISOString(),
    };
  }

  async getAdminSnapshot() {
    return this.withFallback(async () => {
      const prisma = this.prisma as any;
      const [pages, assets, assetFolders, articleComments, menuItems, cmsTags, regions, adoptionListings, animalOrganizations, rabbitDiseases] = await Promise.all([
        this.prisma.cmsPage.findMany({
          include: {
            translations: true,
            tags: { include: { tag: true } },
            sections: {
              include: {
                translations: true,
                media: {
                  include: { asset: true },
                  orderBy: [{ position: 'asc' }, { id: 'asc' }],
                },
              },
              orderBy: [{ position: 'asc' }, { id: 'asc' }],
            },
          },
          orderBy: { slug: 'asc' },
        }),
        this.prisma.cmsAsset.findMany({
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        }),
        this.prisma.cmsAssetFolder.findMany({
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        }),
        this.prisma.articleComment.findMany({
          include: { article: true },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        }),
        this.prisma.cmsMenuItem.findMany({
          include: { translations: true },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        }),
        this.prisma.cmsTag.findMany({
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        }),
        this.prisma.region.findMany({
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        }),
        prisma.adoptionListing?.findMany({
          include: {
            rabbits: {
              include: {
                diseases: { include: { disease: true } },
                media: { include: { asset: true }, orderBy: [{ position: 'asc' }, { id: 'asc' }] },
              },
              orderBy: [{ position: 'asc' }, { id: 'asc' }],
            },
            updates: { include: { asset: true }, orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }] },
          },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        }) ?? [],
        prisma.animalOrganization?.findMany({
          orderBy: [{ position: 'asc' }, { name: 'asc' }],
        }) ?? [],
        prisma.rabbitDisease?.findMany({
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        }) ?? [],
      ]);

      const folderSlugById = new Map(assetFolders.map((folder) => [folder.id, folder.slug]));

      return {
        dbConfigured: Boolean(process.env.DATABASE_URL),
        pages: pages.filter((page) => !NON_EDITABLE_PAGE_SLUGS.has(page.slug)).map((page) => ({
          slug: page.slug,
          template: page.template,
          isPublished: page.isPublished,
          slideshowEnabled: Boolean(page.slideshowEnabled),
          slideshowIntervalSeconds: Math.max(0, Number(page.slideshowIntervalSeconds ?? 10)),
          recommendedProductsIntervalSeconds: Math.max(0, Number(page.recommendedProductsIntervalSeconds ?? 3)),
          slideshow: this.adminSlideshow(page.slideshow),
          shortImageSrc: page.shortImageSrc,
          shortImageAlt: page.shortImageAlt,
          shortImageDescription: page.shortImageDescription,
          shortImagePosition: page.shortImagePosition,
          shortImageSizeMode: page.shortImageSizeMode,
          shortImageMaxSize: page.shortImageMaxSize,
          shortImageFocusX: page.shortImageFocusX ?? 50,
          shortImageFocusY: page.shortImageFocusY ?? 50,
          mainImageFocusX: page.mainImageFocusX ?? 50,
          mainImageFocusY: page.mainImageFocusY ?? 50,
          mainImageSrc: page.mainImageSrc ? this.publicAssetSrc(page.mainImageSrc) : null,
          mainImageAlt: page.mainImageAlt,
          mainImageDescription: page.mainImageDescription,
          mainImageAlign: page.mainImageAlign,
          mainImageSizeMode: page.mainImageSizeMode,
          mainImageMaxSize: page.mainImageMaxSize,
          mainButtonsAlign: page.mainButtonsAlign,
          author: page.author ?? '',
          publishedAt: this.dateInputValue(page.publishedAt ?? page.createdAt),
          tagSlugs: this.mapCmsTags(page.tags).map((tag) => tag.slug),
          tags: this.mapCmsTags(page.tags),
          translations: this.translationMap(page.translations),
          sections: page.sections.map((section) => ({
            key: section.sectionKey,
            icon: section.icon,
            position: section.position,
            area: section.area,
            imageAlign: section.imageAlign,
            imageSizeMode: section.imageSizeMode,
            imageMaxSize: section.imageMaxSize,
            buttonsAlign: section.buttonsAlign,
            translations: this.translationMap(section.translations),
            media: section.media.map((entry) => ({
              assetId: entry.assetId,
              src: this.publicAssetSrc(entry.asset.src),
              alt: entry.asset.alt,
              name: entry.asset.name,
              kind: entry.asset.kind,
              usage: entry.usage,
              description: entry.description,
              position: entry.position,
              focusX: entry.focusX ?? 50,
              focusY: entry.focusY ?? 50,
            })),
          })),
        })),
        assets: assets.map((asset) => ({
          id: asset.id,
          folderId: asset.folderId,
          folderSlug: asset.folderId ? folderSlugById.get(asset.folderId) ?? null : null,
          name: asset.name,
          src: this.publicAssetSrc(asset.src),
          alt: asset.alt,
          kind: asset.kind,
        })),
        assetFolders: assetFolders.map((folder) => ({
          id: folder.id,
          parentId: folder.parentId,
          parentSlug: folder.parentId ? folderSlugById.get(folder.parentId) ?? null : null,
          slug: folder.slug,
          name: folder.name,
          position: folder.position,
        })),
        articleComments: articleComments.map((comment) => ({
          id: comment.id,
          parentId: comment.parentId,
          articleSlug: comment.article.slug,
          author: comment.author,
          body: comment.body,
          status: comment.status,
          isHidden: comment.isHidden,
          createdAt: comment.createdAt,
        })),
        menuItems: menuItems.map((item) => ({
          id: item.id,
          parentId: item.parentId,
          area: item.area,
          label: item.label,
          path: item.path,
          icon: item.icon,
          position: item.position,
          translations: this.translationMap(item.translations),
        })),
        tags: cmsTags.map((tag) => ({
          id: tag.id,
          slug: tag.slug,
          label: tag.label,
          group: tag.group,
          position: tag.position,
        })),
        regions: regions.map((region) => ({
          id: region.id,
          slug: region.slug,
          label: region.label,
          position: region.position,
        })),
        adoptionListings: adoptionListings.map((listing: any) => this.mapAdoptionListing(listing, true)),
        organizations: animalOrganizations.map((organization: any) => this.mapOrganization(organization)),
        rabbitDiseases: rabbitDiseases.map((disease: any) => ({
          id: disease.id,
          slug: disease.slug,
          label: disease.label,
          description: disease.description,
          position: disease.position,
        })),
      };
    }, () => ({
      dbConfigured: Boolean(process.env.DATABASE_URL),
      pages: [],
      assets: [],
      assetFolders: [],
      articleComments: [],
      menuItems: [],
      tags: [],
      regions: [],
      adoptionListings: [],
      rabbitDiseases: [],
      organizations: [],
      error: 'CMS database is not available. Configure DATABASE_URL, run migrations and seed.',
    }));
  }

  async updatePage(slug: string, body: unknown) {
    const data = body as any;
    const submittedSections = Array.isArray(data.sections) ? data.sections : [];
    const submittedSlideshow = Array.isArray(data.slideshow) ? data.slideshow : undefined;
    const submittedSlideshowEnabled = data.slideshowEnabled === undefined
      ? undefined
      : Boolean(data.slideshowEnabled && (submittedSlideshow === undefined || submittedSlideshow.length));
    const submittedSlideshowInterval = data.slideshowIntervalSeconds === undefined
      ? undefined
      : Math.max(0, Math.round(Number(data.slideshowIntervalSeconds) || 0));
    const submittedRecommendedProductsInterval = data.recommendedProductsIntervalSeconds === undefined
      ? undefined
      : Math.max(0, Math.round(Number(data.recommendedProductsIntervalSeconds) || 0));
    const submittedSectionKeys = submittedSections.map((section) => String(section.key));
    if (new Set(submittedSectionKeys).size !== submittedSectionKeys.length) {
      throw new Error('Section keys must be unique');
    }

    const page = await this.prisma.cmsPage.upsert({
      where: { slug },
      update: {
        template: data.template ?? slug,
        isPublished: data.isPublished ?? true,
        slideshowEnabled: submittedSlideshowEnabled,
        slideshowIntervalSeconds: submittedSlideshowInterval,
        recommendedProductsIntervalSeconds: submittedRecommendedProductsInterval,
        slideshow: submittedSlideshow,
        shortImageSrc: data.shortImageSrc ?? null,
        shortImageAlt: data.shortImageAlt ?? null,
        shortImageDescription: data.shortImageDescription ?? null,
        shortImagePosition: data.shortImagePosition ?? 'TOP',
        shortImageSizeMode: data.shortImageSizeMode ?? 'WIDTH',
        shortImageMaxSize: data.shortImageMaxSize ?? null,
        shortImageFocusX: this.focusPercent(data.shortImageFocusX),
        shortImageFocusY: this.focusPercent(data.shortImageFocusY),
        mainImageFocusX: this.focusPercent(data.mainImageFocusX),
        mainImageFocusY: this.focusPercent(data.mainImageFocusY),
        mainImageSrc: data.mainImageSrc ?? null,
        mainImageAlt: data.mainImageAlt ?? null,
        mainImageDescription: data.mainImageDescription ?? null,
        mainImageAlign: data.mainImageAlign ?? 'TOP',
        mainImageSizeMode: data.mainImageSizeMode ?? 'WIDTH',
        mainImageMaxSize: data.mainImageMaxSize ?? null,
        mainButtonsAlign: data.mainButtonsAlign ?? 'LEFT',
        author: this.optionalText(data.author),
        publishedAt: this.optionalDate(data.publishedAt),
      },
      create: {
        slug,
        template: data.template ?? slug,
        isPublished: data.isPublished ?? true,
        slideshowEnabled: submittedSlideshowEnabled ?? false,
        slideshowIntervalSeconds: submittedSlideshowInterval ?? 10,
        recommendedProductsIntervalSeconds: submittedRecommendedProductsInterval ?? 3,
        slideshow: submittedSlideshow,
        shortImageSrc: data.shortImageSrc ?? null,
        shortImageAlt: data.shortImageAlt ?? null,
        shortImageDescription: data.shortImageDescription ?? null,
        shortImagePosition: data.shortImagePosition ?? 'TOP',
        shortImageSizeMode: data.shortImageSizeMode ?? 'WIDTH',
        shortImageMaxSize: data.shortImageMaxSize ?? null,
        shortImageFocusX: this.focusPercent(data.shortImageFocusX),
        shortImageFocusY: this.focusPercent(data.shortImageFocusY),
        mainImageFocusX: this.focusPercent(data.mainImageFocusX),
        mainImageFocusY: this.focusPercent(data.mainImageFocusY),
        mainImageSrc: data.mainImageSrc ?? null,
        mainImageAlt: data.mainImageAlt ?? null,
        mainImageDescription: data.mainImageDescription ?? null,
        mainImageAlign: data.mainImageAlign ?? 'TOP',
        mainImageSizeMode: data.mainImageSizeMode ?? 'WIDTH',
        mainImageMaxSize: data.mainImageMaxSize ?? null,
        mainButtonsAlign: data.mainButtonsAlign ?? 'LEFT',
        author: this.optionalText(data.author),
        publishedAt: this.optionalDate(data.publishedAt),
      },
    });

    await this.syncPageTags(page.id, data.tagSlugs, data.tags);

    for (const language of ['pl', 'en']) {
      const translation = data.translations?.[language];

      if (translation) {
        const title = String(translation.title ?? '').trim() || slug;
        await this.prisma.cmsPageTranslation.upsert({
          where: { pageId_language: { pageId: page.id, language } },
          update: {
            eyebrow: translation.eyebrow ?? null,
            title,
            body: translation.body ?? null,
            shortBody: translation.shortBody ?? null,
            longBody: translation.longBody ?? null,
            buttons: translation.buttons ?? undefined,
          },
          create: {
            pageId: page.id,
            language,
            eyebrow: translation.eyebrow ?? null,
            title,
            body: translation.body ?? null,
            shortBody: translation.shortBody ?? null,
            longBody: translation.longBody ?? null,
            buttons: translation.buttons ?? undefined,
          },
        });
      }
    }

    const removedSections = await this.prisma.cmsSection.findMany({
      where: {
        pageId: page.id,
        ...(submittedSectionKeys.length ? { sectionKey: { notIn: submittedSectionKeys } } : {}),
      },
    });
    const removedSectionIds = removedSections.map((section) => section.id);

    if (removedSectionIds.length) {
      await this.prisma.$transaction([
        this.prisma.cmsSectionMedia.deleteMany({ where: { sectionId: { in: removedSectionIds } } }),
        this.prisma.cmsSectionTranslation.deleteMany({ where: { sectionId: { in: removedSectionIds } } }),
        this.prisma.cmsSection.deleteMany({ where: { id: { in: removedSectionIds } } }),
      ]);
    }

    for (const section of submittedSections) {
      const area = this.sectionArea(section.area);
      const savedSection = await this.prisma.cmsSection.upsert({
        where: { pageId_sectionKey: { pageId: page.id, sectionKey: section.key } },
        update: { icon: section.icon ?? null, position: section.position ?? 0, area, imageAlign: section.imageAlign ?? 'TOP_LEFT', imageSizeMode: section.imageSizeMode ?? 'WIDTH', imageMaxSize: section.imageMaxSize ?? null, buttonsAlign: section.buttonsAlign ?? 'LEFT' },
        create: { pageId: page.id, sectionKey: section.key, icon: section.icon ?? null, position: section.position ?? 0, area, imageAlign: section.imageAlign ?? 'TOP_LEFT', imageSizeMode: section.imageSizeMode ?? 'WIDTH', imageMaxSize: section.imageMaxSize ?? null, buttonsAlign: section.buttonsAlign ?? 'LEFT' },
      });

      for (const language of ['pl', 'en']) {
        const translation = section.translations?.[language];

        if (translation) {
          const title = String(translation.title ?? '').trim() || String(section.key);
          await this.prisma.cmsSectionTranslation.upsert({
            where: { sectionId_language: { sectionId: savedSection.id, language } },
            update: { title, body: translation.body ?? null, linkLabel: translation.linkLabel ?? null, linkUrl: translation.linkUrl ?? null, buttons: translation.buttons ?? undefined },
            create: { sectionId: savedSection.id, language, title, body: translation.body ?? null, linkLabel: translation.linkLabel ?? null, linkUrl: translation.linkUrl ?? null, buttons: translation.buttons ?? undefined },
          });
        }
      }

      if (Array.isArray(section.media)) {
        await this.prisma.cmsSectionMedia.deleteMany({ where: { sectionId: savedSection.id } });

        for (const [position, media] of section.media.filter((entry) => entry.src || entry.assetId).entries()) {
          const asset = await this.ensureAsset({
            id: media.assetId,
            name: media.name ?? media.alt ?? media.src,
            src: media.src,
            alt: media.alt ?? media.name ?? null,
            kind: media.kind ?? 'IMAGE',
            folderId: media.folderId ?? null,
            folderSlug: media.folderSlug ?? null,
          });

          await this.prisma.cmsSectionMedia.create({
            data: {
              sectionId: savedSection.id,
              assetId: asset.id,
              usage: media.usage ?? 'BOTH',
              description: media.description ?? null,
              position,
              focusX: this.focusPercent(media.focusX),
              focusY: this.focusPercent(media.focusY),
            },
          });
        }
      }
    }

    await this.updateMenuLabelForPage(slug, data.translations ?? {});
    if (data.parentPath !== undefined) {
      await this.moveMenuItemForPage(slug, data.parentPath);
    }

    return { ok: true, slug };
  }

  async moderateArticleComment(id: number, body: unknown) {
    const data = body as any;
    const status = String(data.status ?? '');
    const isHidden = data.isHidden;

    if (!['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
      throw new Error('Invalid comment status');
    }

    await this.prisma.articleComment.update({
      where: { id },
      data: {
        status: status as 'PENDING' | 'APPROVED' | 'REJECTED',
        isHidden: typeof isHidden === 'boolean' ? isHidden : status === 'REJECTED',
      },
    });

    return { ok: true, id, status, isHidden: typeof isHidden === 'boolean' ? isHidden : status === 'REJECTED' };
  }

  async setArticleCommentVisibility(id: number, body: unknown) {
    const isHidden = Boolean((body as any).isHidden);

    await this.prisma.articleComment.update({
      where: { id },
      data: { isHidden, status: isHidden ? 'REJECTED' : 'APPROVED' },
    });

    return { ok: true, id, isHidden };
  }

  async deleteArticleComment(id: number) {
    await this.prisma.articleComment.delete({ where: { id } });
    return { ok: true, id };
  }

  async createPage(body: unknown) {
    const data = body as any;
    const title = String(data.translations?.pl?.title ?? '').trim();
    const slug = String(data.slug ?? '').trim() || this.slugify(title);
    const template = String(data.template ?? 'page').trim();

    if (!slug) {
      throw new Error('Page title is required');
    }

    const result = await this.updatePage(slug, {
      ...data,
      slug,
      template,
      isPublished: data.isPublished ?? true,
      translations: data.translations ?? this.defaultPageTranslations(slug),
      sections: data.sections ?? [],
    });

    if (data.parentPath !== undefined) {
      await this.createMenuItemForPage(slug, template, data.parentPath, data.translations);
    }

    return result;
  }

  async updateMenuItemLabel(body: unknown) {
    const data = body as any;
    const path = String(data.path ?? '').trim();
    const label = String(data.label ?? '').trim();
    const language = String(data.language ?? 'pl').trim();

    if (!path || !label) throw new Error('Menu path and label are required');

    const item = await this.prisma.cmsMenuItem.findFirst({ where: { path } });
    if (!item) throw new Error(`Menu item ${path} not found`);

    await this.prisma.cmsMenuItemTranslation.upsert({
      where: { menuItemId_language: { menuItemId: item.id, language } },
      update: { label },
      create: { menuItemId: item.id, language, label },
    });
    if (language === 'pl') {
      await this.prisma.cmsMenuItem.update({ where: { id: item.id }, data: { label } });
    }

    return { ok: true, path, label, language };
  }

  async deleteMenuItem(body: unknown) {
    const data = body as any;
    const path = String(data.path ?? '').trim();
    const protectedPaths = new Set([
      '/',
      '/misja',
      '/fundacja',
      '/fundacja/cel',
      '/fundacja/statut',
      '/fundacja/dane',
      '/media-spolecznosciowe',
      '/kontakt',
      '/sklep',
      '/blog',
      '/adopcje',
      '/adopcje/kroliczki',
      '/adopcje/mapa',
      '/adopcje/kreator-opiekuna',
    ]);

    if (!path) throw new Error('Menu path is required');
    if (protectedPaths.has(path)) throw new Error(`Menu item ${path} cannot be deleted`);

    const root = await this.prisma.cmsMenuItem.findFirst({ where: { path } });
    if (!root) throw new Error(`Menu item ${path} not found`);

    const allItems = await this.prisma.cmsMenuItem.findMany({ select: { id: true, parentId: true } });
    const ids = this.collectMenuItemIds(root.id, allItems);
    await this.prisma.$transaction([
      this.prisma.cmsMenuItemTranslation.deleteMany({ where: { menuItemId: { in: ids } } }),
      ...ids.map((id) => this.prisma.cmsMenuItem.delete({ where: { id } })),
    ]);

    return { ok: true, path, deleted: ids.length };
  }

  async deletePage(slug: string) {
    if (NON_EDITABLE_PAGE_SLUGS.has(slug) || ['home', 'shop', 'blog', 'media-spolecznosciowe', 'pilna-pomoc'].includes(slug)) {
      throw new Error(`Page ${slug} cannot be deleted`);
    }

    const page = await this.prisma.cmsPage.findUnique({ where: { slug }, include: { sections: true } });
    if (!page) throw new Error(`Page ${slug} not found`);

    const sectionIds = page.sections.map((section) => section.id);
    await this.deleteMenuItemsForPage(slug);
    await this.prisma.$transaction([
      this.prisma.cmsSectionMedia.deleteMany({ where: { sectionId: { in: sectionIds } } }),
      this.prisma.cmsSectionTranslation.deleteMany({ where: { sectionId: { in: sectionIds } } }),
      this.prisma.cmsSection.deleteMany({ where: { pageId: page.id } }),
      this.prisma.articleComment.deleteMany({ where: { articleId: page.id } }),
      this.prisma.articleRating.deleteMany({ where: { articleId: page.id } }),
      this.prisma.cmsPageTranslation.deleteMany({ where: { pageId: page.id } }),
      this.prisma.cmsPage.delete({ where: { id: page.id } }),
    ]);

    return { ok: true, slug };
  }

  private async createMenuItemForPage(slug: string, template: string, parentPath: string | null, translations: Record<string, Translation> = {}) {
    const parent = parentPath && parentPath !== 'root'
      ? await this.prisma.cmsMenuItem.findFirst({ where: { path: parentPath } })
      : null;
    const basePath = template === 'article' ? '/blog' : parent?.path === '/' || !parent ? '' : parent.path;
    const path = slug === 'home' ? '/' : `${basePath}/${slug}`.replace(/\/+/g, '/');
    const siblings = await this.prisma.cmsMenuItem.count({ where: { parentId: parent?.id ?? null, area: 'MAIN' } });
    const plLabel = translations.pl?.title ?? translations.pl?.label ?? slug;
    const enLabel = translations.en?.title ?? translations.en?.label ?? plLabel;

    await this.prisma.cmsMenuItem.create({
      data: {
        parentId: parent?.id ?? null,
        area: 'MAIN',
        label: plLabel,
        path,
        icon: template === 'article' ? 'article' : 'description',
        position: siblings,
        translations: {
          create: [
            { language: 'pl', label: plLabel },
            { language: 'en', label: enLabel },
          ],
        },
      },
    });
  }

  private async updateMenuLabelForPage(slug: string, translations: Record<string, Translation>) {
    const menuItem = await this.prisma.cmsMenuItem.findFirst({
      where: slug === 'home' ? { path: '/' } : { path: { endsWith: `/${slug}` } },
    });
    if (!menuItem) return;

    const plLabel = translations.pl?.title ?? translations.pl?.label;
    const enLabel = translations.en?.title ?? translations.en?.label;
    if (plLabel) {
      await this.prisma.cmsMenuItem.update({ where: { id: menuItem.id }, data: { label: plLabel } });
    }
    for (const [language, label] of [['pl', plLabel], ['en', enLabel]] as const) {
      if (!label) continue;
      await this.prisma.cmsMenuItemTranslation.upsert({
        where: { menuItemId_language: { menuItemId: menuItem.id, language } },
        update: { label },
        create: { menuItemId: menuItem.id, language, label },
      });
    }
  }

  private async moveMenuItemForPage(slug: string, parentPath: string | null) {
    const menuItem = await this.prisma.cmsMenuItem.findFirst({
      where: slug === 'home' ? { path: '/' } : { path: { endsWith: `/${slug}` } },
    });
    if (!menuItem) return;

    const parent = parentPath && parentPath !== 'root'
      ? await this.prisma.cmsMenuItem.findFirst({ where: { path: parentPath } })
      : null;

    if (parent?.id === menuItem.id) {
      throw new Error('Menu item cannot be its own parent');
    }

    await this.prisma.cmsMenuItem.update({
      where: { id: menuItem.id },
      data: { parentId: parent?.id ?? null },
    });
  }

  private async deleteMenuItemsForPage(slug: string) {
    const items = await this.prisma.cmsMenuItem.findMany();
    const roots = items.filter((item) => item.path.endsWith(`/${slug}`));
    for (const root of roots) {
      await this.prisma.cmsMenuItem.updateMany({ where: { parentId: root.id }, data: { parentId: root.parentId } });
      await this.prisma.cmsMenuItemTranslation.deleteMany({ where: { menuItemId: root.id } });
      await this.prisma.cmsMenuItem.delete({ where: { id: root.id } });
    }
  }

  private collectMenuItemIds(rootId: number, items: { id: number; parentId: number | null }[]): number[] {
    const children = items.filter((item) => item.parentId === rootId);
    return [...children.flatMap((child) => this.collectMenuItemIds(child.id, items)), rootId];
  }

  async createAsset(body: unknown) {
    const data = body as any;
    const asset = await this.ensureAsset(data);

    return { ok: true, asset };
  }

  async updateAsset(id: number, body: unknown) {
    const data = body as any;
    const folderId = await this.resolveFolderId(data.folderId ?? null, data.folderSlug ?? null);

    const asset = await this.prisma.cmsAsset.update({
      where: { id },
      data: {
        folderId,
        name: data.name,
        src: data.src,
        alt: data.alt ?? null,
        kind: data.kind ?? 'IMAGE',
      },
    });

    return { ok: true, asset };
  }

  async deleteAsset(id: number) {
    const asset = await this.prisma.cmsAsset.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            sectionMedia: true,
            adoptionRabbitMedia: true,
          },
        },
      },
    });

    if (!asset) {
      throw new BadRequestException('Nie znaleziono obrazu w galerii.');
    }

    const pages = await this.prisma.cmsPage.findMany({
      select: {
        slideshow: true,
        mainImageSrc: true,
        shortImageSrc: true,
      },
    });
    const isUsedByPage = pages.some((page) => {
      const slideshow = Array.isArray(page.slideshow) ? page.slideshow as Record<string, unknown>[] : [];
      const isUsedInSlideshow = slideshow.some((slide) => Number(slide['assetId']) === id || slide['src'] === asset.src);
      return isUsedInSlideshow || page.mainImageSrc === asset.src || page.shortImageSrc === asset.src;
    });
    const relationUsageCount = asset._count.sectionMedia + asset._count.adoptionRabbitMedia;

    if (relationUsageCount > 0 || isUsedByPage) {
      throw new BadRequestException('Nie można usunąć obrazu, ponieważ jest używany w treści strony, slideshow lub ogłoszeniu.');
    }

    await this.prisma.cmsAsset.delete({ where: { id } });

    if (asset.src.startsWith('/api/uploads/')) {
      await unlink(join(uploadsPath, basename(asset.src))).catch(() => undefined);
    }

    return { ok: true, id };
  }

  async createAssetFolder(body: unknown) {
    const data = body as any;
    const slug = String(data.slug ?? '').trim();

    if (!slug) {
      throw new Error('Asset folder slug is required');
    }

    const parentId = await this.resolveFolderId(data.parentId ?? null, data.parentSlug ?? null);
    const folder = await this.prisma.cmsAssetFolder.create({
      data: {
        parentId,
        slug,
        name: data.name ?? slug,
        position: Number(data.position ?? 0),
      },
    });

    return { ok: true, folder };
  }

  private async ensureAsset(input: AssetInput) {
    if (input.id) {
      return this.prisma.cmsAsset.findUniqueOrThrow({ where: { id: input.id } });
    }

    const src = String(input.src ?? '').trim();

    if (!src) {
      throw new Error('Asset src is required');
    }

    const folderId = await this.resolveFolderId(input.folderId ?? null, input.folderSlug ?? null);

    return this.prisma.cmsAsset.upsert({
      where: { src },
      update: {
        folderId,
        name: input.name ?? src,
        alt: input.alt ?? null,
        kind: input.kind ?? 'IMAGE',
      },
      create: {
        folderId,
        name: input.name ?? src,
        src,
        alt: input.alt ?? null,
        kind: input.kind ?? 'IMAGE',
      },
    });
  }

  private async resolveFolderId(folderId?: number | null, folderSlug?: string | null): Promise<number | null> {
    if (typeof folderId === 'number') {
      return folderId;
    }

    if (!folderSlug) {
      return null;
    }

    const folder = await this.prisma.cmsAssetFolder.findFirst({ where: { slug: folderSlug } });
    return folder?.id ?? null;
  }

  private slugify(value: string): string {
    const polishCharacters: Record<string, string> = {
      ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z',
    };
    return value
      .replace(/[ąćęłńóśźż]/gi, (character) => polishCharacters[character.toLowerCase()] ?? character)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private defaultPageTranslations(slug: string) {
    return {
      pl: {
        eyebrow: '',
        title: slug,
        body: '',
      },
      en: {
        eyebrow: '',
        title: slug,
        body: '',
      },
    };
  }

  private async findPage(slug: string, language: string) {
    const page = await this.prisma.cmsPage.findUnique({
      where: { slug },
      include: {
        translations: true,
        sections: {
          include: { translations: true, media: { include: { asset: true }, orderBy: { position: 'asc' } } },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        },
        tags: { include: { tag: true } },
      },
    });

    const translation = page ? this.pickTranslation(page.translations, language) : undefined;

    if (!page || !translation) {
      throw new Error(`CMS page ${slug} not found`);
    }

    return { ...page, translation };
  }

  private async requireArticle(slug: string) {
    const article = await this.prisma.cmsPage.findFirst({ where: { slug, template: 'article', isPublished: true } });
    if (!article) throw new Error(`Published article ${slug} not found`);
    return article;
  }

  private async requireUser(username: string, authorization = '') {
    const session = this.verifySessionToken(authorization);
    const id = session?.sub?.trim();
    const email = (session?.email ?? '').trim().toLowerCase();
    const displayName = (session?.username ?? email ?? username).trim();

    if (!session || !id) {
      throw new Error('Logged-in user is required');
    }

    return {
      id,
      email,
      username: displayName || id,
      role: session.role === 'ADMIN' ? 'ADMIN' : 'USER',
    };
  }

  private verifySessionToken(authorization: string): SessionTokenPayload | null {
    const token = authorization.startsWith('Bearer ') ? authorization.slice('Bearer '.length).trim() : '';
    const [payload, signature] = token.split('.');

    if (!payload || !signature) {
      return null;
    }

    const expected = createHmac('sha256', this.sessionSecret()).update(payload).digest('base64url');
    const expectedBuffer = Buffer.from(expected);
    const signatureBuffer = Buffer.from(signature);

    if (expectedBuffer.length !== signatureBuffer.length || !timingSafeEqual(expectedBuffer, signatureBuffer)) {
      return null;
    }

    try {
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as SessionTokenPayload;
      return decoded.exp && decoded.exp > Date.now() ? decoded : null;
    } catch {
      return null;
    }
  }

  private sessionSecret(): string {
    const secret = process.env.IDENTITY_SESSION_SECRET ?? process.env.AUTH_SESSION_SECRET;
    if (!secret) {
      throw new Error('IDENTITY_SESSION_SECRET or AUTH_SESSION_SECRET is required');
    }

    return secret;
  }

  private mapOrganization(organization: any) {
    const type = String(organization.type ?? 'ASSOCIATION');

    return {
      slug: organization.slug,
      name: organization.name,
      shortName: organization.shortName ?? null,
      type: type === 'FOUNDATION' ? 'foundation' : type === 'FOSTER_HOME' ? 'foster-home' : 'association',
      acceptsRabbits: Boolean(organization.acceptsRabbits),
      phone: organization.phone ?? null,
      email: organization.email ?? null,
      website: organization.website ?? null,
      street: organization.street ?? null,
      buildingNo: organization.buildingNo ?? null,
      apartmentNo: organization.apartmentNo ?? null,
      postalCode: organization.postalCode ?? null,
      city: organization.city ?? null,
      region: organization.region ?? null,
      country: organization.country ?? 'Polska',
      latitude: organization.latitude == null ? null : Number(organization.latitude),
      longitude: organization.longitude == null ? null : Number(organization.longitude),
      isVisible: organization.isVisible ?? true,
      position: organization.position ?? 0,
      updatedAt: organization.updatedAt instanceof Date
        ? organization.updatedAt.toISOString()
        : organization.updatedAt ?? null,
    };
  }

  private prepareOrganizationData(body: unknown, fallbackSlug = '') {
    const data = body as any;
    const name = String(data.name ?? '').trim();
    const slug = String(data.slug ?? fallbackSlug).trim() || this.slugify(name);
    const type = String(data.type ?? 'association').toUpperCase().replace('-', '_');

    return {
      slug,
      name,
      shortName: data.shortName ? String(data.shortName).trim() : null,
      krs: data.krs ? String(data.krs).trim() : null,
      type: ['FOUNDATION', 'ASSOCIATION', 'FOSTER_HOME'].includes(type) ? type : 'ASSOCIATION',
      acceptsRabbits: Boolean(data.acceptsRabbits),
      phone: data.phone ? String(data.phone).trim() : null,
      email: data.email ? String(data.email).trim() : null,
      website: data.website ? String(data.website).trim() : null,
      street: data.street ? String(data.street).trim() : null,
      buildingNo: data.buildingNo ? String(data.buildingNo).trim() : null,
      apartmentNo: data.apartmentNo ? String(data.apartmentNo).trim() : null,
      postalCode: data.postalCode ? String(data.postalCode).trim() : null,
      city: data.city ? String(data.city).trim() : null,
      region: data.region ? String(data.region).trim() : null,
      country: data.country ? String(data.country).trim() : 'Polska',
      latitude: data.latitude === null || data.latitude === undefined || data.latitude === '' ? null : Number(data.latitude),
      longitude: data.longitude === null || data.longitude === undefined || data.longitude === '' ? null : Number(data.longitude),
      isVisible: data.isVisible !== false,
      position: Number(data.position ?? 0),
    };
  }

  private optionalText(value: unknown): string | null {
    const text = String(value ?? '').trim();
    return text ? text.slice(0, 191) : null;
  }

  /** A `YYYY-MM-DD` (or ISO) date from the editor; empty or invalid = now. */
  private optionalDate(value: unknown): Date {
    const date = value ? new Date(String(value)) : new Date();
    return Number.isNaN(date.getTime()) ? new Date() : date;
  }

  /** Photo crop point: a whole percent 0–100, centre when missing or invalid. */
  private focusPercent(value: unknown): number {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(100, Math.max(0, Math.round(number))) : 50;
  }

  private dateInputValue(value: unknown): string {
    const date = value instanceof Date ? value : new Date(String(value ?? ''));
    return Number.isNaN(date.getTime())
      ? new Date().toISOString().slice(0, 10)
      : date.toISOString().slice(0, 10);
  }

  private mapAdoptionListing(listing: any, includeLong: boolean) {
    const rabbits = (listing.rabbits ?? []).map((rabbit: any) => {
      const images = (rabbit.media ?? []).map((entry: any) => ({
        src: this.publicAssetSrc(entry.asset.src),
        alt: entry.alt ?? entry.asset.alt ?? rabbit.name,
        focusX: entry.focusX ?? 50,
        focusY: entry.focusY ?? 50,
      }));
      const diseases = (rabbit.diseases ?? []).map((entry: any) => ({
        slug: entry.disease.slug,
        label: entry.disease.label,
        description: entry.disease.description ?? '',
      }));

      return {
        id: rabbit.id,
        name: rabbit.name,
        birthDate: rabbit.birthDate,
        sex: String(rabbit.sex ?? 'UNKNOWN').toLowerCase(),
        homeType: String(rabbit.homeType ?? 'PERMANENT').toLowerCase(),
        homeTypes: [String(rabbit.homeType ?? 'PERMANENT').toLowerCase()],
        seekingSince: this.dateInputValue(rabbit.seekingSince),
        isVaccinated: Boolean(rabbit.isVaccinated),
        isCastrated: Boolean(rabbit.isCastrated),
        hasDiseases: diseases.length > 0,
        diseases,
        description: includeLong ? rabbit.description ?? '' : '',
        story: includeLong ? rabbit.story ?? '' : '',
        traits: this.traitList(rabbit.traits),
        funFacts: includeLong ? rabbit.funFacts ?? '' : '',
        favoriteTreat: rabbit.favoriteTreat ?? '',
        images,
      };
    });
    const updates = (listing.updates ?? []).map((update: any) => ({
      publishedAt: this.dateInputValue(update.publishedAt),
      body: update.body,
      image: update.asset
        ? {
            src: this.publicAssetSrc(update.asset.src),
            alt: update.asset.alt ?? listing.title,
            focusX: update.focusX ?? 50,
            focusY: update.focusY ?? 50,
          }
        : null,
    }));

    return {
      slug: listing.slug,
      title: listing.title,
      names: rabbits.map((rabbit: any) => rabbit.name),
      organization: listing.organization,
      location: listing.location ?? '',
      regionSlug: listing.regionSlug ?? '',
      contactEmail: listing.contactEmail ?? '',
      contactPhone: listing.contactPhone ?? '',
      section: String(listing.section ?? 'ADOPTION').toLowerCase(),
      availableFrom: listing.availableFrom ? this.dateInputValue(listing.availableFrom) : '',
      availabilityNote: listing.availabilityNote ?? '',
      adoptedAt: listing.adoptedAt ? this.dateInputValue(listing.adoptedAt) : '',
      adoptedNote: listing.adoptedNote ?? '',
      facebookUrl: listing.facebookUrl ?? '',
      lastUpdateAt: updates[0]?.publishedAt ?? null,
      updates: includeLong ? updates : [],
      rabbits,
      updatedAt: listing.updatedAt,
    };
  }

  private adoptionSection(value: unknown): 'ADOPTION' | 'RESIDENT' | 'OUTSIDE' | 'ADOPTED' {
    const section = String(value ?? '').toUpperCase();
    return section === 'RESIDENT' || section === 'OUTSIDE' || section === 'ADOPTED' ? section : 'ADOPTION';
  }

  /** An optional date from the editor: empty or invalid = none. */
  private nullableDate(value: unknown): Date | null {
    if (!value) return null;
    const date = new Date(String(value));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  private traitList(value: unknown): string[] {
    const list = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
    return list.map((entry) => String(entry).trim()).filter(Boolean).slice(0, 12);
  }

  private fallbackAdoptionRegions() {
    return [
      { slug: 'dolnoslaskie', label: 'Dolnośląskie', position: 10 },
      { slug: 'kujawsko-pomorskie', label: 'Kujawsko-pomorskie', position: 20 },
      { slug: 'lubelskie', label: 'Lubelskie', position: 30 },
      { slug: 'lubuskie', label: 'Lubuskie', position: 40 },
      { slug: 'lodzkie', label: 'Łódzkie', position: 50 },
      { slug: 'malopolskie', label: 'Małopolskie', position: 60 },
      { slug: 'mazowieckie', label: 'Mazowieckie', position: 70 },
      { slug: 'opolskie', label: 'Opolskie', position: 80 },
      { slug: 'podkarpackie', label: 'Podkarpackie', position: 90 },
      { slug: 'podlaskie', label: 'Podlaskie', position: 100 },
      { slug: 'pomorskie', label: 'Pomorskie', position: 110 },
      { slug: 'slaskie', label: 'Śląskie', position: 120 },
      { slug: 'swietokrzyskie', label: 'Świętokrzyskie', position: 130 },
      { slug: 'warminsko-mazurskie', label: 'Warmińsko-mazurskie', position: 140 },
      { slug: 'wielkopolskie', label: 'Wielkopolskie', position: 150 },
      { slug: 'zachodniopomorskie', label: 'Zachodniopomorskie', position: 160 },
    ];
  }

  private fallbackAdoptions(): any[] {
    return [];
  }

  private buildMenuTree(items: DbMenuItem[], language: string, parentId: number | null = null): NavLink[] {
    return items
      .filter((item) => item.parentId === parentId)
      .sort((first, second) => first.position - second.position || first.id - second.id)
      .map((item) => ({
        label: this.localized(item.translations, language, 'label') ?? item.label,
        path: item.path,
        icon: item.icon,
        featured: item.featured || undefined,
        children: this.buildMenuTree(items, language, item.id),
      }))
      .map((item) => (item.children?.length ? item : { ...item, children: undefined }));
  }

  private localizeSection(section: any, language: string) {
    const translation = this.pickTranslation<Translation>(section.translations, language);

    return {
      key: section.sectionKey,
      icon: section.icon,
      title: translation?.title ?? '',
      body: translation?.body ?? '',
      linkLabel: translation?.linkLabel ?? '',
      linkUrl: translation?.linkUrl ?? '',
      buttons: this.localizedButtons(translation?.buttons),
      area: String(section.area ?? 'SECTION').toLowerCase(),
      imageAlign: String(section.imageAlign ?? 'TOP').toLowerCase(),
      imageSizeMode: String(section.imageSizeMode ?? 'WIDTH').toLowerCase(),
      imageMaxSize: section.imageMaxSize ?? null,
      buttonsAlign: String(section.buttonsAlign ?? 'LEFT').toLowerCase(),
      image: section.media?.[0]?.asset
        ? { src: this.publicAssetSrc(section.media[0].asset.src), alt: section.media[0].asset.alt ?? translation?.title ?? '', description: section.media[0].description ?? null, focusX: section.media[0].focusX ?? 50, focusY: section.media[0].focusY ?? 50 }
        : null,
      imageDescription: section.media?.[0]?.description ?? null,
    };
  }

  private adminSlideshow(value: unknown) {
    if (!Array.isArray(value)) return [];

    return value
      .filter((slide: any) => slide?.src)
      .map((slide: any, position) => ({
        assetId: slide.assetId ?? null,
        name: slide.name ?? null,
        src: this.publicAssetSrc(String(slide.src)),
        alt: String(slide.alt ?? ''),
        focusX: this.focusPercent(slide.focusX),
        focusY: this.focusPercent(slide.focusY),
        textPosition: this.slideshowTextPosition(slide.textPosition),
        buttonPosition: this.slideshowButtonPosition(slide.buttonPosition),
        position,
        translations: {
          pl: this.slideshowTranslation(slide.translations?.pl),
          en: this.slideshowTranslation(slide.translations?.en),
        },
      }));
  }

  private localizeSlideshow(value: unknown, language: string) {
    return this.adminSlideshow(value).map((slide: any) => {
      const translation = slide.translations?.[language]
        ?? slide.translations?.pl
        ?? slide.translations?.en
        ?? this.slideshowTranslation(null);

      return {
        src: slide.src,
        alt: slide.alt,
        focusX: slide.focusX,
        focusY: slide.focusY,
        textPosition: String(slide.textPosition).toLowerCase().replace(/_/g, '-'),
        buttonPosition: String(slide.buttonPosition).toLowerCase(),
        body: translation.body,
        button: translation.buttonLabel
          ? { label: translation.buttonLabel, url: translation.buttonUrl }
          : null,
      };
    });
  }

  private slideshowTranslation(value: any) {
    return {
      body: String(value?.body ?? ''),
      buttonLabel: String(value?.buttonLabel ?? ''),
      buttonUrl: String(value?.buttonUrl ?? ''),
    };
  }

  private slideshowTextPosition(value: unknown): string {
    const position = String(value ?? 'BOTTOM_LEFT').toUpperCase().replace(/-/g, '_');
    return ['TOP_LEFT', 'TOP_RIGHT', 'BOTTOM_RIGHT', 'BOTTOM_LEFT', 'CENTER'].includes(position)
      ? position
      : 'BOTTOM_LEFT';
  }

  private slideshowButtonPosition(value: unknown): string {
    const position = String(value ?? 'BELOW').toUpperCase();
    return ['ABOVE', 'RIGHT', 'BELOW', 'LEFT'].includes(position) ? position : 'BELOW';
  }

  private localizeMainBlock(page: any) {
    return {
      body: page.translation.body ?? '',
      buttons: this.localizedButtons(page.translation.buttons),
      image: page.mainImageSrc
        ? { src: this.publicAssetSrc(page.mainImageSrc), alt: page.mainImageAlt ?? page.translation.title, description: page.mainImageDescription ?? null, focusX: page.mainImageFocusX ?? 50, focusY: page.mainImageFocusY ?? 50 }
        : null,
      imageDescription: page.mainImageDescription ?? null,
      imageAlign: String(page.mainImageAlign ?? 'TOP').toLowerCase(),
      imageSizeMode: String(page.mainImageSizeMode ?? 'WIDTH').toLowerCase(),
      imageMaxSize: page.mainImageMaxSize ?? null,
      buttonsAlign: String(page.mainButtonsAlign ?? 'LEFT').toLowerCase(),
    };
  }

  private buildArticleCommentTree(comments: any[], viewerUserId: string) {
    const mapped = comments.map((comment) => {
      const upVotes = (comment.votes ?? []).filter((vote: any) => vote.value > 0).length;
      const downVotes = (comment.votes ?? []).filter((vote: any) => vote.value < 0).length;
      const userVote = viewerUserId
        ? (comment.votes ?? []).find((vote: any) => vote.userId === viewerUserId)?.value ?? null
        : null;

      return {
        id: comment.id,
        parentId: comment.parentId ?? null,
        author: comment.author,
        body: comment.body,
        createdAt: comment.createdAt,
        upVotes,
        downVotes,
        userVote,
        replies: [] as any[],
      };
    });
    const byId = new Map(mapped.map((comment) => [comment.id, comment]));
    const roots: any[] = [];

    for (const comment of mapped) {
      if (comment.parentId && byId.has(comment.parentId)) {
        byId.get(comment.parentId)?.replies.push(comment);
      } else {
        roots.push(comment);
      }
    }

    return roots;
  }

  private mapCmsTags(tags: Array<{ tag: { slug: string; label: string; group: string | null } }> = []): CmsTagDto[] {
    return tags
      .map((entry) => ({ slug: entry.tag.slug, label: entry.tag.label, group: entry.tag.group }))
      .sort((first, second) => first.label.localeCompare(second.label));
  }

  private async syncPageTags(pageId: number, tagSlugs: unknown, submittedTags: unknown = []) {
    if (!Array.isArray(tagSlugs)) {
      return;
    }

    const slugs = [...new Set(tagSlugs.map((slug) => String(slug)).filter(Boolean))];
    const tagLabels = new Map<string, string>();
    if (Array.isArray(submittedTags)) {
      for (const tag of submittedTags as Array<{ slug?: unknown; label?: unknown }>) {
        const slug = String(tag?.slug ?? '').trim();
        const label = String(tag?.label ?? '').trim();
        if (slug && label) {
          tagLabels.set(slug, label);
        }
      }
    }

    const tags = slugs.length
      ? await Promise.all(slugs.map((slug, position) => this.prisma.cmsTag.upsert({
          where: { slug },
          update: {
            label: tagLabels.get(slug) ?? slug,
          },
          create: {
            slug,
            label: tagLabels.get(slug) ?? slug,
            group: null,
            position,
          },
        })))
      : [];

    await this.prisma.cmsPageTag.deleteMany({ where: { pageId } });

    if (tags.length) {
      await this.prisma.cmsPageTag.createMany({
        data: tags.map((tag) => ({ pageId, tagId: tag.id })),
        skipDuplicates: true,
      });
    }
  }

  private localizedButtons(value: unknown): Array<{ label: string; url: string }> {
    return Array.isArray(value)
      ? value.filter((button: any) => button?.url).map((button: any) => ({
          label: String(button.label ?? 'Więcej'),
          url: String(button.url),
        }))
      : [];
  }

  private sectionArea(value: unknown): 'RIGHT' | 'SECTION' {
    return String(value ?? 'SECTION').toUpperCase() === 'RIGHT' ? 'RIGHT' : 'SECTION';
  }

  private publicAssetSrc(src: string): string {
    if (/^(?:https?:)?\/\//.test(src) || src.startsWith('data:') || src.startsWith('blob:')) {
      return src;
    }

    if (src.startsWith('/api/uploads/')) {
      return src;
    }

    if (src.startsWith('/uploads/')) {
      return `/api${src}`;
    }

    return src.startsWith('/') ? src : `/${src}`;
  }

  private pickTranslation<T extends { language: string }>(translations: T[], language: string): T | undefined {
    const normalized = this.isEnglish(language) ? 'en' : 'pl';

    return translations.find((translation) => translation.language === normalized)
      ?? translations.find((translation) => translation.language === 'pl')
      ?? translations[0];
  }

  private localized(translations: Translation[], language: string, key: keyof Translation): string | undefined {
    const translation = this.pickTranslation(translations, language);
    const value = translation?.[key];

    return typeof value === 'string' ? value : undefined;
  }

  private translationMap(translations: Translation[]) {
    return translations.reduce<Record<string, Translation>>((map, translation) => {
      map[translation.language] = translation;
      return map;
    }, {});
  }

  private async withFallback<T>(factory: () => Promise<T>, fallback: () => T): Promise<T> {
    try {
      return await factory();
    } catch {
      return fallback();
    }
  }

  private isEnglish(language: string): boolean {
    return language.toLowerCase().startsWith('en');
  }

  private fallbackNavigation(language: string) {
    if (!this.isEnglish(language)) {
      return navigation;
    }

    return {
      main: [
        {
          label: 'Królicza Nora',
          path: '/',
          icon: 'home',
          children: [
            { label: 'Mission', path: '/misja', icon: 'eco' },
            {
              label: 'Foundation',
              path: '/fundacja',
              icon: 'volunteer_activism',
              children: [
                { label: 'Maczek Rabbit Burrow Foundation', path: '/fundacja/o-fundacji', icon: 'volunteer_activism' },
                { label: 'Statute', path: '/fundacja/statut', icon: 'gavel' },
                { label: 'Rabbits for adoption', path: '/fundacja/adopcje', icon: 'pets' },
              ],
            },
            { label: 'Foster animals', path: '/zwierzaki-na-tymczasie', icon: 'pets' },
            { label: 'Social media', path: '/media-spolecznosciowe', icon: 'share' },
            { label: 'Video', path: '/wideo', icon: 'smart_display' },
            { label: 'Contact', path: '/kontakt', icon: 'mail' },
          ],
        },
        { label: 'Blog', path: '/blog', icon: 'article' },
        {
          label: 'Adoptions',
          path: '/adopcje',
          icon: 'favorite',
          children: [
            { label: 'Rabbits for adoption', path: '/adopcje/kroliczki', icon: 'pets' },
            { label: 'Map search', path: '/adopcje/mapa', icon: 'map' },
            { label: 'Guardian creator', path: '/adopcje/kreator-opiekuna', icon: 'favorite' },
          ],
        },
      ],
      utility: [
        { label: 'Account', path: '/konto', icon: 'account_circle' },
        { label: 'Accessibility', path: '/dostepnosc', icon: 'accessibility_new' },
      ],
    };
  }

  private fallbackHomePage(language: string) {
    return this.isEnglish(language)
      ? {
          eyebrow: 'Królicza Nora',
          title: 'The main website of the Rabbit Burrow Foundation.',
          body: 'This is where we will tell the story of the mission, foster care, adoptions and everyday work.',
          sections: [],
        }
      : {
          eyebrow: 'Królicza Nora',
          title: 'Strona główna Fundacji Króliczej Nory.',
          body: 'Tu opowiemy o misji, tymczasach, adopcjach i codziennej pracy.',
          sections: [],
        };
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
