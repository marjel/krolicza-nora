import { BadRequestException, Injectable } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';

import { MailService } from '../mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { navigation, products, shopCategories } from './cms.seed';
import { CategoryNode, NavLink, ProductDetail, ProductSummary } from './cms.types';
import { ORGANIZATION_IMPORT } from './organization-import.data';

const NON_EDITABLE_PAGE_SLUGS = new Set(['dostepnosc', 'koszyk', 'konto', 'checkout']);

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
  exp?: number;
}
type CmsTagDto = {
  slug: string;
  label: string;
  group?: string | null;
};
type DbCategory = {
  id: number;
  parentId: number | null;
  slug: string;
  label: string;
  description: string | null;
  status: 'ACTIVE' | 'FUTURE';
  position: number;
  translations: Translation[];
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

  async getBlog(language: string) {
    return this.withFallback(async () => {
      const [blog, articles] = await Promise.all([
        this.findPage('blog', language),
        this.prisma.cmsPage.findMany({
          where: { template: 'article', isPublished: true },
          include: { translations: true, tags: { include: { tag: true } } },
          orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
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
            image: article.shortImageSrc ? { src: this.publicAssetSrc(article.shortImageSrc), alt: article.shortImageAlt ?? translation?.title ?? article.slug, description: article.shortImageDescription ?? null } : null,
            imagePosition: article.shortImagePosition.toLowerCase(),
            imageSizeMode: article.shortImageSizeMode.toLowerCase(),
            imageMaxSize: article.shortImageMaxSize,
            tags: this.mapCmsTags(article.tags),
            updatedAt: article.updatedAt,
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

  async getArticle(slug: string, language: string, username = '') {
    return this.withFallback(async () => {
      const article = await this.prisma.cmsPage.findFirst({
        where: { slug, template: 'article', isPublished: true },
        include: {
          translations: true,
          sections: {
            include: { translations: true, media: { include: { asset: true }, orderBy: { position: 'asc' } } },
            orderBy: [{ position: 'asc' }, { id: 'asc' }],
          },
          comments: {
            where: { isHidden: false },
            include: { user: true, votes: { include: { user: true } } },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
          ratings: {
            include: { user: true },
          },
          tags: { include: { tag: true } },
        },
      });

      if (!article) {
        throw new Error(`Published article ${slug} not found`);
      }

      const translation = this.pickTranslation(article.translations, language);
      const ratingValues = article.ratings.map((rating) => rating.value);
      const userRating = article.ratings.find((rating) => rating.user.email === username)?.value ?? null;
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
        tags: this.mapCmsTags(article.tags),
        main: mainBlock,
        rightBlock: rightBlock ? this.localizeSection(rightBlock, language) : null,
        updatedAt: article.updatedAt,
        sections: article.sections
          .filter((section) => this.sectionArea(section.area) !== 'RIGHT')
          .map((section) => this.localizeSection(section, language)),
        comments: this.buildArticleCommentTree(article.comments, username),
        rating: {
          average: ratingValues.length ? ratingValues.reduce((sum, value) => sum + value, 0) / ratingValues.length : 0,
          count: ratingValues.length,
          userValue: userRating,
        },
      };
    }, () => ({
      slug,
      eyebrow: 'Blog',
      title: this.isEnglish(language) ? 'Article unavailable' : 'Artykuł niedostępny',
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
      data: { articleId: article.id, userId: user.id, parentId, body: commentBody, status: 'APPROVED' },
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
    }, () => ORGANIZATION_IMPORT.filter((organization) => organization.isVisible).map((organization) => this.mapOrganization(organization)));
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

    const listing = await (this.prisma as any).adoptionListing.upsert({
      where: { slug },
      update: {
        slug: cleanSlug,
        title,
        organization: String(data.organization ?? '').trim() || 'Fundacja Króliczej Nory',
        location: String(data.location ?? '').trim() || null,
        regionSlug: String(data.regionSlug ?? '').trim() || null,
        contactEmail: String(data.contactEmail ?? '').trim() || null,
        isPublished: data.isPublished ?? true,
        position: Number(data.position ?? 0),
      },
      create: {
        slug: cleanSlug,
        title,
        organization: String(data.organization ?? '').trim() || 'Fundacja Króliczej Nory',
        location: String(data.location ?? '').trim() || null,
        regionSlug: String(data.regionSlug ?? '').trim() || null,
        contactEmail: String(data.contactEmail ?? '').trim() || null,
        isPublished: data.isPublished ?? true,
        position: Number(data.position ?? 0),
      },
    });

    await (this.prisma as any).adoptionRabbit.deleteMany({ where: { listingId: listing.id } });

    for (const [position, rabbit] of rabbits.entries()) {
      const name = String(rabbit.name ?? '').trim();
      if (!name) continue;

      const savedRabbit = await (this.prisma as any).adoptionRabbit.create({
        data: {
          listingId: listing.id,
          name,
          birthDate: rabbit.birthDate ? new Date(rabbit.birthDate) : null,
          sex: String(rabbit.sex ?? 'UNKNOWN').toUpperCase(),
          isVaccinated: Boolean(rabbit.isVaccinated),
          isCastrated: Boolean(rabbit.isCastrated),
          description: rabbit.description ?? null,
          position,
        },
      });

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
          data: { rabbitId: savedRabbit.id, assetId: asset.id, alt: image.alt ?? asset.alt ?? name, position: imagePosition },
        });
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
      },
    });

    return { ok: true, adoption: this.mapAdoptionListing(saved, true) };
  }

  async deleteAdoptionListing(slug: string) {
    await (this.prisma as any).adoptionListing.delete({ where: { slug } });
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
  async getShop(language: string) {
    return this.withFallback(async () => {
      const page = await this.findPage('shop', language);
      const callout = page.sections.map((section) => this.localizeSection(section, language)).find((section) => section.key === 'callout');

      return {
        eyebrow: page.translation.eyebrow ?? '',
        title: page.translation.title,
        body: page.translation.body ?? '',
          callout: callout ?? null,
        categories: await this.getCategoryTree(language),
      };
    }, () => this.fallbackShop(language));
  }

  async getCategory(slug: string, language: string) {
    return this.withFallback(async () => {
      const categories = await this.prisma.productCategory.findMany({
        include: { translations: true },
      });
      const category = categories.find((entry) => entry.slug === slug);

      if (!category) {
        throw new Error(`Category ${slug} not found`);
      }

      const categorySlugs = this.categorySlugsForProductListing(categories, category);

      const products = await this.prisma.product.findMany({
        where: { isActive: true, category: { slug: { in: categorySlugs } } },
        include: {
          category: true,
          media: { orderBy: { position: 'asc' } },
          translations: true,
          tags: { include: { tag: true } },
        },
        orderBy: { id: 'asc' },
      });

      return {
        title: this.localized(category.translations, language, 'label') ?? category.label,
        body: this.localized(category.translations, language, 'description') ?? category.description ?? this.categoryBody(language),
        filters: this.filters(language),
        products: products.map((product) => this.mapProduct(product, language)),
      };
    }, () => this.fallbackCategory(slug, language));
  }

  async getProduct(id: string, language: string): Promise<ProductDetail> {
    return this.withFallback(async () => {
      const product = await this.prisma.product.findFirst({
        where: { OR: [{ sku: id }, { slug: id }] },
        include: {
          category: true,
          media: { orderBy: { position: 'asc' } },
          translations: true,
          tags: { include: { tag: { include: { translations: true } } } },
        },
      });

      if (!product) {
        throw new Error(`Product ${id} not found`);
      }

      const summary = this.mapProduct(product, language);
      const translation = this.pickTranslation(product.translations, language);

      return {
        ...summary,
        longDescription: translation?.longDescription ?? summary.description,
        properties: this.productProperties(product, language),
      };
    }, () => this.fallbackProduct(id, language));
  }

  getCheckout(language: string) {
    return {
      steps: this.isEnglish(language)
        ? ['Cart', 'Details', 'Delivery', 'Payment', 'Summary']
        : ['Koszyk', 'Dane', 'Dostawa', 'Płatność', 'Podsumowanie'],
    };
  }

  async getAdminSnapshot() {
    return this.withFallback(async () => {
      const prisma = this.prisma as any;
      const [pages, categories, products, assets, assetFolders, articleComments, menuItems, cmsTags, regions, adoptionListings, animalOrganizations, rabbitDiseases] = await Promise.all([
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
        this.prisma.productCategory.findMany({
          include: { translations: true },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        }),
        this.prisma.product.findMany({
          include: {
            category: true,
            media: { orderBy: { position: 'asc' } },
            translations: true,
          },
          orderBy: { sku: 'asc' },
        }),
        this.prisma.cmsAsset.findMany({
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        }),
        this.prisma.cmsAssetFolder.findMany({
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        }),
        this.prisma.articleComment.findMany({
          include: { article: true, user: true },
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

      const parentSlugByCategoryId = new Map(categories.map((category) => [category.id, categories.find((parent) => parent.id === category.parentId)?.slug ?? null]));
      const folderSlugById = new Map(assetFolders.map((folder) => [folder.id, folder.slug]));

      return {
        dbConfigured: Boolean(process.env.DATABASE_URL),
        pages: pages.filter((page) => !NON_EDITABLE_PAGE_SLUGS.has(page.slug)).map((page) => ({
          slug: page.slug,
          template: page.template,
          isPublished: page.isPublished,
          shortImageSrc: page.shortImageSrc,
          shortImageAlt: page.shortImageAlt,
          shortImageDescription: page.shortImageDescription,
          shortImagePosition: page.shortImagePosition,
          shortImageSizeMode: page.shortImageSizeMode,
          shortImageMaxSize: page.shortImageMaxSize,
          mainImageSrc: page.mainImageSrc ? this.publicAssetSrc(page.mainImageSrc) : null,
          mainImageAlt: page.mainImageAlt,
          mainImageDescription: page.mainImageDescription,
          mainImageAlign: page.mainImageAlign,
          mainImageSizeMode: page.mainImageSizeMode,
          mainImageMaxSize: page.mainImageMaxSize,
          mainButtonsAlign: page.mainButtonsAlign,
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
            })),
          })),
        })),
        categories: categories.map((category) => ({
          id: category.id,
          slug: category.slug,
          parentId: category.parentId,
          parentSlug: parentSlugByCategoryId.get(category.id),
          label: category.label,
          description: category.description,
          status: category.status,
          position: category.position,
          isVisible: category.isVisible,
          translations: this.translationMap(category.translations),
        })),
        products: products.map((product) => ({
          sku: product.sku,
          slug: product.slug,
          categorySlug: product.category?.slug,
          name: product.name,
          description: product.description,
          priceCents: product.priceCents,
          stock: product.stock,
          isActive: product.isActive,
          translations: this.translationMap(product.translations),
          media: product.media.map((media) => ({
            src: this.publicAssetSrc(media.src),
            alt: media.alt,
            kind: media.kind,
            usage: media.usage,
            position: media.position,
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
          author: comment.user.email,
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
      categories: [],
      products: [],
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
    const submittedSectionKeys = submittedSections.map((section) => String(section.key));
    if (new Set(submittedSectionKeys).size !== submittedSectionKeys.length) {
      throw new Error('Section keys must be unique');
    }

    const page = await this.prisma.cmsPage.upsert({
      where: { slug },
      update: {
        template: data.template ?? slug,
        isPublished: data.isPublished ?? true,
        shortImageSrc: data.shortImageSrc ?? null,
        shortImageAlt: data.shortImageAlt ?? null,
        shortImageDescription: data.shortImageDescription ?? null,
        shortImagePosition: data.shortImagePosition ?? 'TOP',
        shortImageSizeMode: data.shortImageSizeMode ?? 'WIDTH',
        shortImageMaxSize: data.shortImageMaxSize ?? null,
        mainImageSrc: data.mainImageSrc ?? null,
        mainImageAlt: data.mainImageAlt ?? null,
        mainImageDescription: data.mainImageDescription ?? null,
        mainImageAlign: data.mainImageAlign ?? 'TOP',
        mainImageSizeMode: data.mainImageSizeMode ?? 'WIDTH',
        mainImageMaxSize: data.mainImageMaxSize ?? null,
        mainButtonsAlign: data.mainButtonsAlign ?? 'LEFT',
      },
      create: {
        slug,
        template: data.template ?? slug,
        isPublished: data.isPublished ?? true,
        shortImageSrc: data.shortImageSrc ?? null,
        shortImageAlt: data.shortImageAlt ?? null,
        shortImageDescription: data.shortImageDescription ?? null,
        shortImagePosition: data.shortImagePosition ?? 'TOP',
        shortImageSizeMode: data.shortImageSizeMode ?? 'WIDTH',
        shortImageMaxSize: data.shortImageMaxSize ?? null,
        mainImageSrc: data.mainImageSrc ?? null,
        mainImageAlt: data.mainImageAlt ?? null,
        mainImageDescription: data.mainImageDescription ?? null,
        mainImageAlign: data.mainImageAlign ?? 'TOP',
        mainImageSizeMode: data.mainImageSizeMode ?? 'WIDTH',
        mainImageMaxSize: data.mainImageMaxSize ?? null,
        mainButtonsAlign: data.mainButtonsAlign ?? 'LEFT',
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
    if (NON_EDITABLE_PAGE_SLUGS.has(slug) || ['home', 'shop', 'blog'].includes(slug)) {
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

  async updateCategory(slug: string, body: unknown) {
    const data = body as any;
    const category = await this.prisma.productCategory.findUnique({ where: { slug } });

    if (!category) {
      throw new Error(`Category ${slug} not found`);
    }

    const parent = data.parentSlug ? await this.prisma.productCategory.findUnique({ where: { slug: data.parentSlug } }) : null;

    await this.prisma.productCategory.update({
      where: { slug },
      data: {
        label: data.label,
        description: data.description ?? null,
        status: data.status ?? 'ACTIVE',
        position: data.position ?? category.position,
        parentId: data.parentSlug ? parent?.id ?? category.parentId : null,
        isVisible: data.isVisible ?? true,
      },
    });

    for (const language of ['pl', 'en']) {
      const translation = data.translations?.[language];

      if (translation?.label) {
        await this.prisma.productCategoryTranslation.upsert({
          where: { categoryId_language: { categoryId: category.id, language } },
          update: { label: translation.label, description: translation.description ?? null },
          create: { categoryId: category.id, language, label: translation.label, description: translation.description ?? null },
        });
      }
    }

    return { ok: true, slug };
  }

  async createCategory(body: unknown) {
    const data = body as any;
    const label = String(data.label ?? data.translations?.pl?.label ?? '').trim();
    const slug = String(data.slug ?? '').trim() || this.slugify(label);

    if (!slug) {
      throw new Error('Category name is required');
    }

    const parent = data.parentSlug ? await this.prisma.productCategory.findUnique({ where: { slug: data.parentSlug } }) : null;
    const category = await this.prisma.productCategory.create({
      data: {
        slug,
        label: label || slug,
        description: data.description ?? null,
        status: data.status ?? 'ACTIVE',
        position: Number(data.position ?? 0),
        parentId: parent?.id ?? null,
        isVisible: data.isVisible ?? true,
      },
    });

    for (const language of ['pl', 'en']) {
      const translation = data.translations?.[language] ?? { label: data.label ?? slug, description: data.description ?? null };
      await this.prisma.productCategoryTranslation.upsert({
        where: { categoryId_language: { categoryId: category.id, language } },
        update: { label: translation.label ?? data.label ?? slug, description: translation.description ?? null },
        create: { categoryId: category.id, language, label: translation.label ?? data.label ?? slug, description: translation.description ?? null },
      });
    }

    return { ok: true, slug };
  }

  async deleteCategory(slug: string) {
    const category = await this.prisma.productCategory.findUnique({ where: { slug } });
    if (!category) throw new Error(`Category ${slug} not found`);

    await this.prisma.$transaction([
      this.prisma.productCategory.updateMany({ where: { parentId: category.id }, data: { parentId: category.parentId } }),
      this.prisma.product.updateMany({ where: { categoryId: category.id }, data: { categoryId: category.parentId } }),
      this.prisma.productCategoryTranslation.deleteMany({ where: { categoryId: category.id } }),
      this.prisma.productCategory.delete({ where: { id: category.id } }),
    ]);

    return { ok: true, slug };
  }

  async updateProduct(sku: string, body: unknown) {
    const data = body as any;
    const product = await this.prisma.product.findUnique({ where: { sku } });

    if (!product) {
      throw new Error(`Product ${sku} not found`);
    }

    const category = data.categorySlug
      ? await this.prisma.productCategory.findUnique({ where: { slug: data.categorySlug } })
      : null;
    const categoryId = data.categorySlug === '' ? null : category?.id ?? product.categoryId;

    await this.prisma.product.update({
      where: { sku },
      data: {
        name: data.name,
        description: data.description ?? null,
        priceCents: Number(data.priceCents ?? product.priceCents),
        stock: Number(data.stock ?? product.stock),
        isActive: data.isActive ?? true,
        categoryId,
      },
    });

    for (const language of ['pl', 'en']) {
      const translation = data.translations?.[language];

      if (translation?.name) {
        await this.prisma.productTranslation.upsert({
          where: { productId_language: { productId: product.id, language } },
          update: {
            name: translation.name,
            description: translation.description ?? null,
            longDescription: translation.longDescription ?? null,
            properties: translation.properties ?? undefined,
          },
          create: {
            productId: product.id,
            language,
            name: translation.name,
            description: translation.description ?? null,
            longDescription: translation.longDescription ?? null,
            properties: translation.properties ?? undefined,
          },
        });
      }
    }

    if (Array.isArray(data.media)) {
      await this.prisma.productMedia.deleteMany({ where: { productId: product.id } });

      for (const [position, media] of data.media.filter((entry) => entry.src).entries()) {
        await this.ensureAsset({
          name: media.name ?? media.alt ?? media.src,
          src: media.src,
          alt: media.alt ?? data.name,
          kind: media.kind ?? 'IMAGE',
          folderId: media.folderId ?? null,
          folderSlug: media.folderSlug ?? null,
        });

        await this.prisma.productMedia.create({
          data: {
            productId: product.id,
            src: media.src,
            alt: media.alt ?? data.name,
            usage: media.usage ?? 'BOTH',
            position,
          },
        });
      }
    }

    return { ok: true, sku };
  }

  async createProduct(body: unknown) {
    const data = body as any;
    const sku = String(data.sku ?? '').trim();
    const slug = String(data.slug ?? sku).trim();

    if (!sku) {
      throw new Error('Product SKU is required');
    }

    const category = data.categorySlug
      ? await this.prisma.productCategory.findUnique({ where: { slug: data.categorySlug } })
      : null;

    const product = await this.prisma.product.create({
      data: {
        sku,
        slug,
        name: data.name ?? sku,
        description: data.description ?? null,
        priceCents: Number(data.priceCents ?? 0),
        stock: Number(data.stock ?? 0),
        isActive: data.isActive ?? true,
        categoryId: category?.id ?? null,
      },
    });

    for (const language of ['pl', 'en']) {
      const translation = data.translations?.[language] ?? {};
      await this.prisma.productTranslation.create({
        data: {
          productId: product.id,
          language,
          name: translation.name ?? data.name ?? sku,
          description: translation.description ?? data.description ?? null,
          longDescription: translation.longDescription ?? null,
          properties: translation.properties ?? undefined,
        },
      });
    }

    if (Array.isArray(data.media)) {
      for (const [position, media] of data.media.filter((entry) => entry.src).entries()) {
        await this.ensureAsset({
          name: media.name ?? media.alt ?? media.src,
          src: media.src,
          alt: media.alt ?? data.name,
          kind: media.kind ?? 'IMAGE',
          folderId: media.folderId ?? null,
          folderSlug: media.folderSlug ?? null,
        });

        await this.prisma.productMedia.create({
          data: {
            productId: product.id,
            src: media.src,
            alt: media.alt ?? data.name,
            usage: media.usage ?? 'BOTH',
            position,
          },
        });
      }
    }

    return { ok: true, sku };
  }

  async deleteProduct(sku: string) {
    await this.prisma.product.delete({ where: { sku } });
    return { ok: true, sku };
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

  private async getCategoryTree(language: string): Promise<CategoryNode[]> {
    const categories = await this.prisma.productCategory.findMany({
      where: { isVisible: true },
      include: { translations: true },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
    });

    if (!categories.length) {
      throw new Error('CMS categories are empty');
    }

    return this.buildCategoryTree(categories, language);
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
    const email = (session?.email ?? username).trim().toLowerCase();

    if (!session || !email || (username && username.trim().toLowerCase() !== email)) {
      throw new Error('Logged-in user is required');
    }

    return this.prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        password: 'identity-managed',
        role: session.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER',
      },
    });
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

  private mapProduct(product: any, language: string): ProductSummary {
    const translation = this.pickTranslation<Translation>(product.translations ?? [], language);
    const media = product.media ?? [];
    const shortMedia = media.filter((entry) => entry.usage === 'SHORT' || entry.usage === 'BOTH');
    const longMedia = media.filter((entry) => entry.usage === 'LONG' || entry.usage === 'BOTH');
    const image = shortMedia[0] ?? media[0] ?? { src: 'assets/products/hay.png', alt: translation?.name ?? product.name };
    const gallery = longMedia.length ? longMedia : shortMedia.length ? shortMedia : media;

    return {
      id: product.sku,
      name: translation?.name ?? product.name,
      description: translation?.description ?? product.description ?? '',
      priceCents: product.priceCents,
      stock: product.stock ?? 0,
      tags: (product.tags ?? []).map((entry: any) => entry.tag.slug),
      categorySlug: product.category?.slug ?? 'siano',
      image: { src: this.publicAssetSrc(image.src), alt: image.alt },
      gallery: gallery.length
        ? gallery.map((entry) => ({ src: this.publicAssetSrc(entry.src), alt: entry.alt }))
        : [{ src: this.publicAssetSrc(image.src), alt: image.alt }],
    };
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

  private mapAdoptionListing(listing: any, includeLong: boolean) {
    const rabbits = (listing.rabbits ?? []).map((rabbit: any) => {
      const images = (rabbit.media ?? []).map((entry: any) => ({
        src: this.publicAssetSrc(entry.asset.src),
        alt: entry.alt ?? entry.asset.alt ?? rabbit.name,
      }));
      const diseases = (rabbit.diseases ?? []).map((entry: any) => ({
        slug: entry.disease.slug,
        label: entry.disease.label,
        description: entry.disease.description ?? '',
      }));

      return {
        name: rabbit.name,
        birthDate: rabbit.birthDate,
        sex: String(rabbit.sex ?? 'UNKNOWN').toLowerCase(),
        isVaccinated: Boolean(rabbit.isVaccinated),
        isCastrated: Boolean(rabbit.isCastrated),
        hasDiseases: diseases.length > 0,
        diseases,
        description: includeLong ? rabbit.description ?? '' : '',
        images,
      };
    });

    return {
      slug: listing.slug,
      title: listing.title,
      names: rabbits.map((rabbit: any) => rabbit.name),
      organization: listing.organization,
      location: listing.location ?? '',
      regionSlug: listing.regionSlug ?? '',
      contactEmail: listing.contactEmail ?? '',
      rabbits,
      updatedAt: listing.updatedAt,
    };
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

  private fallbackAdoptions() {
    return [
      {
        slug: 'pola-i-tola',
        title: 'Pola i Tola szukają wspólnego domu',
        names: ['Pola', 'Tola'],
        organization: 'Fundacja Króliczej Nory',
        location: 'Poznań',
        regionSlug: 'wielkopolskie',
        contactEmail: 'kroliczanora.poznan@gmail.com',
        updatedAt: new Date(0),
        rabbits: [
          {
            name: 'Pola',
            birthDate: null,
            sex: 'female',
            isVaccinated: true,
            isCastrated: true,
            hasDiseases: false,
            diseases: [],
            description: '<p>Pola jest spokojna i ciekawska. Najlepiej odnajdzie się w domu, który rozumie potrzeby pary królików.</p>',
            images: [{ src: '/assets/products/realistic/rabbit-probiotic.png', alt: 'Pola' }],
          },
          {
            name: 'Tola',
            birthDate: null,
            sex: 'female',
            isVaccinated: true,
            isCastrated: true,
            hasDiseases: false,
            diseases: [],
            description: '<p>Tola jest odważniejsza i dodaje Poli pewności. Dziewczyny są nierozłączne.</p>',
            images: [{ src: '/assets/products/realistic/rabbit-herbs.png', alt: 'Tola' }],
          },
        ],
      },
    ];
  }

  private productProperties(product: any, language: string): string[] {
    const translation = this.pickTranslation<Translation>(product.translations ?? [], language);

    if (Array.isArray(translation?.properties)) {
      return translation.properties.map(String);
    }

    const tags = product.tags ?? [];
    const tagLabels = tags.map((entry) => this.localized(entry.tag.translations, language, 'label') ?? entry.tag.label);

    return tagLabels.length ? tagLabels : this.isEnglish(language)
      ? ['Test product', 'CMS-powered data', 'Ready for variants and media']
      : ['Produkt testowy', 'Dane z CMS', 'Gotowe pod warianty i media'];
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

  private buildCategoryTree(categories: DbCategory[], language: string, parentId: number | null = null): CategoryNode[] {
    return categories
      .filter((category) => category.parentId === parentId)
      .sort((first, second) => first.position - second.position || first.id - second.id)
      .map((category) => ({
        label: this.localized(category.translations, language, 'label') ?? category.label,
        slug: category.slug,
        description: this.localized(category.translations, language, 'description') ?? category.description ?? undefined,
        status: (category.status === 'FUTURE' ? 'future' : 'active') as CategoryNode['status'],
        children: this.buildCategoryTree(categories, language, category.id),
      }))
      .map((category) => (category.children?.length ? category : { ...category, children: undefined }));
  }

  private categorySlugsForProductListing(categories: DbCategory[], category: DbCategory): string[] {
    const slugs = new Set<string>();
    const visit = (parent: DbCategory): void => {
      slugs.add(parent.slug);
      categories
        .filter((candidate) => candidate.parentId === parent.id)
        .forEach((child) => visit(child));
    };

    visit(category);

    const aliases: Record<string, string[]> = {
      'kroliki-siano': ['siano'],
      'kroliki-galazki': ['galazki'],
    };

    for (const slug of [...slugs]) {
      aliases[slug]?.forEach((alias) => slugs.add(alias));
    }

    return [...slugs];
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
        ? { src: this.publicAssetSrc(section.media[0].asset.src), alt: section.media[0].asset.alt ?? translation?.title ?? '', description: section.media[0].description ?? null }
        : null,
      imageDescription: section.media?.[0]?.description ?? null,
    };
  }

  private localizeMainBlock(page: any) {
    return {
      body: page.translation.body ?? '',
      buttons: this.localizedButtons(page.translation.buttons),
      image: page.mainImageSrc
        ? { src: this.publicAssetSrc(page.mainImageSrc), alt: page.mainImageAlt ?? page.translation.title, description: page.mainImageDescription ?? null }
        : null,
      imageDescription: page.mainImageDescription ?? null,
      imageAlign: String(page.mainImageAlign ?? 'TOP').toLowerCase(),
      imageSizeMode: String(page.mainImageSizeMode ?? 'WIDTH').toLowerCase(),
      imageMaxSize: page.mainImageMaxSize ?? null,
      buttonsAlign: String(page.mainButtonsAlign ?? 'LEFT').toLowerCase(),
    };
  }

  private buildArticleCommentTree(comments: any[], username: string) {
    const mapped = comments.map((comment) => {
      const upVotes = (comment.votes ?? []).filter((vote: any) => vote.value > 0).length;
      const downVotes = (comment.votes ?? []).filter((vote: any) => vote.value < 0).length;
      const userVote = (comment.votes ?? []).find((vote: any) => vote.user?.email === username)?.value ?? null;

      return {
        id: comment.id,
        parentId: comment.parentId ?? null,
        author: comment.user.email,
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

  private filters(language: string): string[] {
    return this.isEnglish(language)
      ? ['Available now', 'Recommended for rabbits', 'Supports the foundation']
      : ['Dostępne od ręki', 'Polecane dla królików', 'Wspiera fundację'];
  }

  private categoryBody(language: string): string {
    return this.isEnglish(language)
      ? 'Product listings are powered by the CMS and backend. This view already reserves space for filters, sorting and products.'
      : 'Listing produktów jest zasilany z CMS i backendu. Na razie pokazujemy miejsce pod filtr, sortowanie i produkty.';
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
        { label: 'The Rabbit Burrow Shop', path: '/sklep', icon: 'storefront', featured: true, children: this.categoriesToNavLinks(shopCategories) },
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
          title: 'The main site and gateway to the shop.',
          body: 'This is where we will tell the story of the mission, foster care, adoptions and everyday work.',
          sections: [],
        }
      : {
          eyebrow: 'Królicza Nora',
          title: 'Strona główna serwisu i wejście do sklepu.',
          body: 'Tu opowiemy o misji, tymczasach, adopcjach i codziennej pracy.',
          sections: [],
        };
  }

  private fallbackShop(language: string) {
    return {
      eyebrow: this.isEnglish(language) ? 'The Rabbit Burrow Shop' : 'Sklep w Króliczej Norze',
      title: this.isEnglish(language) ? 'The shop should be fast, clear and strongly exposed.' : 'Sklep ma być szybki, czytelny i mocno wyeksponowany.',
      body: this.isEnglish(language) ? 'Categories are prepared as a CMS tree.' : 'Kategorie są przygotowane jako drzewo CMS.',
      calloutTitle: this.isEnglish(language) ? 'Backend-managed categories' : 'Kategorie zarządzane z backendu',
      calloutBody: this.isEnglish(language)
        ? 'The administrator will change order, names, statuses and visibility without a frontend deployment.'
        : 'Administrator zmieni kolejność, nazwy, statusy i widoczność bez wdrożenia frontendu.',
      callout: {
        key: 'callout',
        icon: null,
        title: this.isEnglish(language) ? 'Backend-managed categories' : 'Kategorie zarządzane z backendu',
        body: this.isEnglish(language)
          ? 'The administrator will change order, names, statuses and visibility without a frontend deployment.'
          : 'Administrator zmieni kolejność, nazwy, statusy i widoczność bez wdrożenia frontendu.',
        linkLabel: '',
        linkUrl: '',
        buttons: [],
        area: 'section',
        imageAlign: 'top',
        imageSizeMode: 'width',
        imageMaxSize: null,
        buttonsAlign: 'left',
        image: null,
        imageDescription: null,
      },
      categories: shopCategories,
    };
  }

  private fallbackCategory(slug: string, language: string) {
    return {
      title: slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' '),
      body: this.categoryBody(language),
      filters: this.filters(language),
      products,
    };
  }

  private fallbackProduct(id: string, language: string): ProductDetail {
    const product = products.find((entry) => entry.id === id) ?? products[0];

    return {
      ...product,
      longDescription: this.isEnglish(language)
        ? 'Detailed product content will be managed in the CMS.'
        : 'Szczegółowy opis produktu będzie zarządzany w CMS.',
      properties: this.isEnglish(language)
        ? ['Test product', 'CMS-powered data', 'Ready for variants and media']
        : ['Produkt testowy', 'Dane z CMS', 'Gotowe pod warianty i media'],
    };
  }

  private categoriesToNavLinks(categories: CategoryNode[]): NavLink[] {
    return categories.map((category) => ({
      label: category.label,
      path: `/sklep/kategoria/${category.slug}`,
      icon: category.status === 'future' ? 'schedule' : 'chevron_right',
      children: category.children ? this.categoriesToNavLinks(category.children) : undefined,
    }));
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
