import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { navigation, products, shopCategories } from './cms.seed';
import { CategoryNode, NavLink, ProductDetail, ProductSummary } from './cms.types';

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

@Injectable()
export class CmsService {
  constructor(private readonly prisma: PrismaService) {}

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
    return this.withFallback(async () => {
      const page = await this.findPage('home', language);
      const sections = page.sections.map((section) => this.localizeSection(section, language));
      const mission = sections.find((section) => section.key === 'mission');

      return {
        eyebrow: page.translation.eyebrow ?? '',
        title: page.translation.title,
        body: page.translation.body ?? '',
        missionTitle: mission?.title ?? '',
        missionBody: mission?.body ?? '',
        sections: sections.map(({ title, body, icon }) => ({ title, body, icon: icon ?? 'article' })),
      };
    }, () => this.fallbackHomePage(language));
  }

  async getPublicPage(slug: string, language: string) {
    return this.withFallback(async () => {
      const page = await this.findPage(slug, language);

      if (!page.isPublished) {
        throw new Error(`CMS page ${slug} is not published`);
      }

      return {
        slug: page.slug,
        eyebrow: page.translation.eyebrow ?? '',
        title: page.translation.title,
        body: page.translation.body ?? '',
        sections: page.sections.map((section) => this.localizeSection(section, language)),
      };
    }, () => ({
      slug,
      eyebrow: '',
      title: slug,
      body: '',
      sections: [],
    }));
  }

  async getBlog(language: string) {
    return this.withFallback(async () => {
      const [blog, articles] = await Promise.all([
        this.findPage('blog', language),
        this.prisma.cmsPage.findMany({
          where: { template: 'article', isPublished: true },
          include: { translations: true },
          orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        }),
      ]);

      return {
        eyebrow: blog.translation.eyebrow ?? 'Blog',
        title: blog.translation.title,
        body: blog.translation.body ?? '',
        articles: articles.map((article) => {
          const translation = this.pickTranslation(article.translations, language);
          return {
            slug: article.slug,
            eyebrow: translation?.eyebrow ?? '',
            title: translation?.title ?? article.slug,
            excerpt: translation?.shortBody ?? translation?.body ?? '',
            image: article.shortImageSrc ? { src: article.shortImageSrc, alt: article.shortImageAlt ?? translation?.title ?? article.slug } : null,
            imagePosition: article.shortImagePosition.toLowerCase(),
            updatedAt: article.updatedAt,
          };
        }),
      };
    }, () => ({
      eyebrow: 'Blog',
      title: this.isEnglish(language) ? 'Articles' : 'Artykuły',
      body: '',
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
            include: { translations: true },
            orderBy: [{ position: 'asc' }, { id: 'asc' }],
          },
          comments: {
            where: { status: 'APPROVED' },
            include: { user: true },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
          ratings: {
            include: { user: true },
          },
        },
      });

      if (!article) {
        throw new Error(`Published article ${slug} not found`);
      }

      const translation = this.pickTranslation(article.translations, language);
      const ratingValues = article.ratings.map((rating) => rating.value);
      const userRating = article.ratings.find((rating) => rating.user.email === username)?.value ?? null;
      return {
        slug: article.slug,
        eyebrow: translation?.eyebrow ?? '',
        title: translation?.title ?? article.slug,
        body: translation?.longBody ?? translation?.body ?? '',
        updatedAt: article.updatedAt,
        sections: article.sections.map((section) => this.localizeSection(section, language)),
        comments: article.comments.map((comment) => ({
          id: comment.id,
          author: comment.user.email,
          body: comment.body,
          createdAt: comment.createdAt,
        })),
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
      updatedAt: new Date(0),
      sections: [],
      comments: [],
      rating: { average: 0, count: 0, userValue: null },
    }));
  }

  async createArticleComment(slug: string, body: unknown) {
    const data = body as any;
    const user = await this.requireUser(String(data.username ?? ''));
    const article = await this.requireArticle(slug);
    const commentBody = String(data.body ?? '').trim();

    if (!commentBody) {
      throw new Error('Comment body is required');
    }

    if (commentBody.length > 2000) {
      throw new Error('Comment body is too long');
    }

    const comment = await this.prisma.articleComment.create({
      data: { articleId: article.id, userId: user.id, body: commentBody },
    });

    return { ok: true, id: comment.id, status: comment.status };
  }

  async rateArticle(slug: string, body: unknown) {
    const data = body as any;
    const user = await this.requireUser(String(data.username ?? ''));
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

    return { ok: true, value };
  }

  async getShop(language: string) {
    return this.withFallback(async () => {
      const page = await this.findPage('shop', language);
      const callout = page.sections.map((section) => this.localizeSection(section, language)).find((section) => section.key === 'callout');

      return {
        eyebrow: page.translation.eyebrow ?? '',
        title: page.translation.title,
        body: page.translation.body ?? '',
        calloutTitle: callout?.title ?? '',
        calloutBody: callout?.body ?? '',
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
      const [pages, categories, products, assets, assetFolders, articleComments] = await Promise.all([
        this.prisma.cmsPage.findMany({
          include: {
            translations: true,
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
          shortImagePosition: page.shortImagePosition,
          translations: this.translationMap(page.translations),
          sections: page.sections.map((section) => ({
            key: section.sectionKey,
            icon: section.icon,
            position: section.position,
            translations: this.translationMap(section.translations),
            media: section.media.map((entry) => ({
              assetId: entry.assetId,
              src: entry.asset.src,
              alt: entry.asset.alt,
              name: entry.asset.name,
              kind: entry.asset.kind,
              usage: entry.usage,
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
            src: media.src,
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
          src: asset.src,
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
          articleSlug: comment.article.slug,
          author: comment.user.email,
          body: comment.body,
          status: comment.status,
          createdAt: comment.createdAt,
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
      error: 'CMS database is not available. Configure DATABASE_URL, run migrations and seed.',
    }));
  }

  async updatePage(slug: string, body: unknown) {
    const data = body as any;
    const page = await this.prisma.cmsPage.upsert({
      where: { slug },
      update: {
        template: data.template ?? slug,
        isPublished: data.isPublished ?? true,
        shortImageSrc: data.shortImageSrc ?? null,
        shortImageAlt: data.shortImageAlt ?? null,
        shortImagePosition: data.shortImagePosition ?? 'TOP',
      },
      create: {
        slug,
        template: data.template ?? slug,
        isPublished: data.isPublished ?? true,
        shortImageSrc: data.shortImageSrc ?? null,
        shortImageAlt: data.shortImageAlt ?? null,
        shortImagePosition: data.shortImagePosition ?? 'TOP',
      },
    });

    for (const language of ['pl', 'en']) {
      const translation = data.translations?.[language];

      if (translation?.title) {
        await this.prisma.cmsPageTranslation.upsert({
          where: { pageId_language: { pageId: page.id, language } },
          update: {
            eyebrow: translation.eyebrow ?? null,
            title: translation.title,
            body: translation.body ?? null,
            shortBody: translation.shortBody ?? null,
            longBody: translation.longBody ?? null,
          },
          create: {
            pageId: page.id,
            language,
            eyebrow: translation.eyebrow ?? null,
            title: translation.title,
            body: translation.body ?? null,
            shortBody: translation.shortBody ?? null,
            longBody: translation.longBody ?? null,
          },
        });
      }
    }

    for (const section of data.sections ?? []) {
      const savedSection = await this.prisma.cmsSection.upsert({
        where: { pageId_sectionKey: { pageId: page.id, sectionKey: section.key } },
        update: { icon: section.icon ?? null, position: section.position ?? 0 },
        create: { pageId: page.id, sectionKey: section.key, icon: section.icon ?? null, position: section.position ?? 0 },
      });

      for (const language of ['pl', 'en']) {
        const translation = section.translations?.[language];

        if (translation?.title) {
          await this.prisma.cmsSectionTranslation.upsert({
            where: { sectionId_language: { sectionId: savedSection.id, language } },
            update: { title: translation.title, body: translation.body ?? null },
            create: { sectionId: savedSection.id, language, title: translation.title, body: translation.body ?? null },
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
              position,
            },
          });
        }
      }
    }

    return { ok: true, slug };
  }

  async moderateArticleComment(id: number, body: unknown) {
    const status = String((body as any).status ?? '');

    if (!['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
      throw new Error('Invalid comment status');
    }

    await this.prisma.articleComment.update({
      where: { id },
      data: { status: status as 'PENDING' | 'APPROVED' | 'REJECTED' },
    });

    return { ok: true, id, status };
  }

  async createPage(body: unknown) {
    const data = body as any;
    const slug = String(data.slug ?? '').trim();
    const template = String(data.template ?? 'page').trim();

    if (!slug) {
      throw new Error('Page slug is required');
    }

    return this.updatePage(slug, {
      ...data,
      slug,
      template,
      isPublished: data.isPublished ?? true,
      translations: data.translations ?? this.defaultPageTranslations(slug),
      sections: data.sections ?? [],
    });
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
    const slug = String(data.slug ?? '').trim();

    if (!slug) {
      throw new Error('Category slug is required');
    }

    const parent = data.parentSlug ? await this.prisma.productCategory.findUnique({ where: { slug: data.parentSlug } }) : null;
    const category = await this.prisma.productCategory.create({
      data: {
        slug,
        label: data.label ?? slug,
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
          include: { translations: true },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
        },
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

  private async requireUser(username: string) {
    const user = await this.prisma.user.findUnique({ where: { email: username } });
    if (!user) throw new Error('Logged-in user is required');
    return user;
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
      image: { src: image.src, alt: image.alt },
      gallery: gallery.length ? gallery.map((entry) => ({ src: entry.src, alt: entry.alt })) : [{ src: image.src, alt: image.alt }],
    };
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
    };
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
          missionTitle: 'Mission',
          missionBody: 'We do not promote cages or pens.',
          sections: [],
        }
      : {
          eyebrow: 'Królicza Nora',
          title: 'Strona główna serwisu i wejście do sklepu.',
          body: 'Tu opowiemy o misji, tymczasach, adopcjach i codziennej pracy.',
          missionTitle: 'Misja',
          missionBody: 'Nie promujemy klatek ani kojców.',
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
}
