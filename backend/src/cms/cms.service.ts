import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { navigation, products, shopCategories } from './cms.seed';
import { CategoryNode, NavLink, ProductDetail, ProductSummary } from './cms.types';

type Translation = {
  language: string;
  label?: string | null;
  title?: string | null;
  body?: string | null;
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
      const category = await this.prisma.productCategory.findUnique({
        where: { slug },
        include: { translations: true },
      });

      if (!category) {
        throw new Error(`Category ${slug} not found`);
      }

      const products = await this.prisma.product.findMany({
        where: { isActive: true, category: { slug } },
        include: {
          category: true,
          media: { orderBy: { position: 'asc' } },
          translations: true,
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

  private mapProduct(product: any, language: string): ProductSummary {
    const translation = this.pickTranslation<Translation>(product.translations ?? [], language);
    const media = product.media ?? [];
    const image = media[0] ?? { src: 'assets/products/hay.png', alt: translation?.name ?? product.name };

    return {
      id: product.sku,
      name: translation?.name ?? product.name,
      description: translation?.description ?? product.description ?? '',
      priceCents: product.priceCents,
      categorySlug: product.category?.slug ?? 'siano',
      image: { src: image.src, alt: image.alt },
      gallery: media.length ? media.map((entry) => ({ src: entry.src, alt: entry.alt })) : [{ src: image.src, alt: image.alt }],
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
            { label: 'Mission', path: '/#misja', icon: 'eco' },
            { label: 'Foster animals', path: '/#tymczasy', icon: 'pets' },
            { label: 'Social media', path: '/#media-spolecznosciowe', icon: 'share' },
            { label: 'Video', path: '/#wideo', icon: 'smart_display' },
          ],
        },
        { label: 'In The Rabbit Burrow', path: '/sklep', icon: 'storefront', featured: true, children: this.categoriesToNavLinks(shopCategories) },
        { label: 'Blog', path: '/blog', icon: 'article' },
        {
          label: 'Foundation',
          path: '/fundacja',
          icon: 'volunteer_activism',
          children: [
            { label: 'Maczek Rabbit Burrow Foundation', path: '/fundacja#fundacja-kroliczej-nory', icon: 'volunteer_activism' },
            { label: 'Statute', path: '/fundacja#statut', icon: 'gavel' },
            { label: 'Rabbits for adoption', path: '/fundacja#adopcje', icon: 'pets' },
          ],
        },
        { label: 'Contact', path: '/kontakt', icon: 'mail' },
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
      eyebrow: this.isEnglish(language) ? 'In The Rabbit Burrow' : 'W Króliczej Norze',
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
