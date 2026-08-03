import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail.service';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService, private readonly mail: MailService) {}

  async createOrder(body: unknown, authorization = '') {
    const input = body as any;
    const customer = input.customer ?? {};
    const delivery = input.delivery ?? {};
    const items = Array.isArray(input.items) ? input.items : [];
    if (!/^\S+@\S+\.\S+$/.test(String(customer.email ?? ''))) throw new BadRequestException('Podaj poprawny adres e-mail.');
    if (!String(customer.firstName ?? '').trim() || !String(customer.lastName ?? '').trim() || !String(customer.phone ?? '').trim()) throw new BadRequestException('Uzupełnij dane osobowe.');
    if (!items.length) throw new BadRequestException('Koszyk jest pusty.');
    if (!input.acceptedTerms) throw new BadRequestException('Akceptacja regulaminu jest wymagana.');

    const products = await this.prisma.product.findMany({ where: { sku: { in: items.map((item: any) => String(item.id)) }, isActive: true } });
    if (products.length !== new Set(items.map((item: any) => String(item.id))).size) throw new BadRequestException('Jeden z produktów nie jest już dostępny.');
    const normalizedItems = items.map((item: any) => {
      const product = products.find((entry) => entry.sku === String(item.id));
      const quantity = Number(item.quantity);
      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new BadRequestException('Nieprawidłowa liczba produktów.');
      return { productId: product.id, quantity, priceCents: product.priceCents };
    });
    const deliveryCents = Math.max(0, Number(input.deliveryCents) || 0);
    const totalCents = normalizedItems.reduce((sum, item) => sum + item.priceCents * item.quantity, 0) + deliveryCents;
    let externalUserId: string | undefined;
    if (authorization.startsWith('Bearer ')) externalUserId = (await this.requireSession(authorization)).id;
    const paymentMethod = String(input.paymentMethod ?? 'TRANSFER').toUpperCase();
    const providers = ['P24', 'PAYU', 'STRIPE', 'BLIK', 'CARD', 'TRANSFER', 'COD'];
    if (!providers.includes(paymentMethod)) throw new BadRequestException('Nieobsługiwana metoda płatności.');

    const order = await this.prisma.order.create({ data: {
      externalUserId, customerEmail: String(customer.email).toLowerCase(), customer, delivery,
      deliveryCents, totalCents, paymentMethod, acceptedTermsAt: new Date(),
      items: { create: normalizedItems }, payment: { create: { provider: paymentMethod as any } },
    } });
    const orderNumber = `KN-${String(order.id).padStart(6, '0')}`;
    let emailSent = true;
    try {
      await this.mail.sendOrderConfirmation(order.customerEmail, orderNumber, `${(totalCents / 100).toFixed(2)} zł`);
    } catch (error) {
      emailSent = false;
      console.error(`[order:${orderNumber}] confirmation email failed`, error);
    }
    return { id: order.id, orderNumber, totalCents, paymentRequired: paymentMethod !== 'COD', emailSent, status: order.status };
  }

  async getCategories(language: string) {
    const categories = await this.prisma.productCategory.findMany({
      where: { isVisible: true },
      include: { translations: true },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
    });
    return this.buildCategoryTree(categories, language);
  }

  async getCategory(slug: string, language: string) {
    const categories = await this.prisma.productCategory.findMany({ include: { translations: true } });
    const category = categories.find((entry) => entry.slug === slug);
    if (!category) throw new NotFoundException(`Category ${slug} not found`);

    const products = await this.prisma.product.findMany({
      where: { isActive: true, category: { slug: { in: this.descendantSlugs(categories, category) } } },
      include: { category: true, media: { orderBy: { position: 'asc' } }, translations: true, ratings: true },
      orderBy: { id: 'asc' },
    });

    return {
      eyebrow: this.localized(category.translations, language, 'eyebrow')
        ?? (this.isEnglish(language) ? 'Shop category' : 'Kategoria sklepu'),
      title: this.localized(category.translations, language, 'label') ?? category.label,
      body: this.localized(category.translations, language, 'description') ?? category.description ?? '',
      tags: this.stringArray(category.tags),
      filters: this.isEnglish(language)
        ? ['Available now', 'Recommended for rabbits', 'Supports the foundation']
        : ['Dostępne od ręki', 'Polecane dla królików', 'Wspiera fundację'],
      products: products.map((product) => this.mapProduct(product, language)),
    };
  }

  async getProduct(id: string, language: string, userId = '') {
    const product = await this.prisma.product.findFirst({
      where: { OR: [{ sku: id }, { slug: id }] },
      include: {
        category: true,
        media: { orderBy: { position: 'asc' } },
        translations: true,
        ratings: true,
        comments: {
          where: { isHidden: false },
          include: { votes: true },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
      },
    });
    if (!product) throw new NotFoundException(`Product ${id} not found`);

    const summary = this.mapProduct(product, language, userId);
    const translation = this.pickTranslation(product.translations, language);
    return {
      ...summary,
      longDescription: translation?.longDescription ?? summary.description,
      properties: Array.isArray(translation?.properties) ? translation.properties.map(String) : [],
      comments: this.buildProductCommentTree(product.comments, userId),
    };
  }

  async createProductComment(id: string, body: unknown, authorization: string) {
    const session = await this.requireSession(authorization);
    const product = await this.requireProduct(id);
    const input = body as any;
    const commentBody = String(input.body ?? '').trim();
    if (!commentBody) throw new BadRequestException('Treść komentarza jest wymagana.');
    if (commentBody.length > 2000) throw new BadRequestException('Komentarz może mieć maksymalnie 2000 znaków.');

    const parentId = input.parentId === null || input.parentId === undefined ? null : Number(input.parentId);
    if (parentId) {
      const parent = await this.prisma.productComment.findFirst({ where: { id: parentId, productId: product.id, isHidden: false } });
      if (!parent) throw new NotFoundException('Komentarz nadrzędny nie istnieje.');
    }

    const comment = await this.prisma.productComment.create({
      data: { productId: product.id, userId: session.id, author: session.username, parentId, body: commentBody },
    });
    return { ok: true, id: comment.id };
  }

  async rateProduct(id: string, body: unknown, authorization: string) {
    const session = await this.requireSession(authorization);
    const product = await this.requireProduct(id);
    const value = Number((body as any)?.value);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new BadRequestException('Ocena musi być liczbą całkowitą od 1 do 5.');
    }

    await this.prisma.productRating.upsert({
      where: { productId_userId: { productId: product.id, userId: session.id } },
      update: { value },
      create: { productId: product.id, userId: session.id, value },
    });
    const ratings = await this.prisma.productRating.findMany({ where: { productId: product.id } });
    return { ok: true, rating: this.productRating(ratings, session.id) };
  }

  async voteProductComment(id: number, body: unknown, authorization: string) {
    const session = await this.requireSession(authorization);
    const value = Number((body as any)?.value);
    if (![1, -1].includes(value)) throw new BadRequestException('Głos musi mieć wartość 1 albo -1.');

    const comment = await this.prisma.productComment.findFirst({ where: { id, isHidden: false } });
    if (!comment) throw new NotFoundException('Komentarz nie istnieje.');
    const existing = await this.prisma.productCommentVote.findUnique({ where: { commentId_userId: { commentId: id, userId: session.id } } });
    const nextValue = existing?.value === value ? null : value;

    if (nextValue === null) {
      await this.prisma.productCommentVote.delete({ where: { commentId_userId: { commentId: id, userId: session.id } } });
    } else {
      await this.prisma.productCommentVote.upsert({
        where: { commentId_userId: { commentId: id, userId: session.id } },
        update: { value },
        create: { commentId: id, userId: session.id, value },
      });
    }

    const votes = await this.prisma.productCommentVote.findMany({ where: { commentId: id } });
    return {
      ok: true,
      id,
      upVotes: votes.filter((vote) => vote.value > 0).length,
      downVotes: votes.filter((vote) => vote.value < 0).length,
      userVote: nextValue,
    };
  }

  async deleteProductComment(id: number, authorization: string) {
    const session = await this.requireSession(authorization);
    const comment = await this.prisma.productComment.findUnique({ where: { id } });
    if (!comment) throw new NotFoundException('Komentarz nie istnieje.');
    if (comment.userId !== session.id && session.role !== 'admin') {
      throw new ForbiddenException('Komentarz może usunąć tylko autor lub administrator.');
    }
    await this.prisma.productComment.delete({ where: { id } });
    return { ok: true, id };
  }

  async searchProducts(rawQuery: string, language: string) {
    const query = this.normalizeSearchText(rawQuery);
    if (query.length < 2) return [];

    const products = await this.prisma.product.findMany({
      where: { isActive: true },
      include: {
        category: { include: { translations: true } },
        media: { orderBy: { position: 'asc' } },
        translations: true,
        ratings: true,
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      take: 500,
    });

    return products
      .map((product) => ({ product, score: this.productSearchScore(product, query, language) }))
      .filter((entry) => entry.score > 0)
      .sort((left, right) => right.score - left.score || left.product.name.localeCompare(right.product.name, language))
      .slice(0, 8)
      .map(({ product }) => this.mapProduct(product, language));
  }

  getCheckout(language: string) {
    return {
      steps: this.isEnglish(language)
        ? ['Cart', 'Details', 'Delivery', 'Payment', 'Review']
        : ['Koszyk', 'Dane', 'Dostawa', 'Płatność', 'Sprawdź'],
    };
  }

  async getAdminSnapshot() {
    const [categories, products] = await Promise.all([
      this.prisma.productCategory.findMany({ include: { translations: true }, orderBy: [{ position: 'asc' }, { id: 'asc' }] }),
      this.prisma.product.findMany({ include: { category: true, translations: true, media: { orderBy: { position: 'asc' } } }, orderBy: { id: 'asc' } }),
    ]);

    return {
      dbConfigured: Boolean(process.env.COMMERCE_DATABASE_URL),
      categories: categories.map((category) => ({
        id: category.id,
        slug: category.slug,
        parentId: category.parentId,
        parentSlug: categories.find((parent) => parent.id === category.parentId)?.slug ?? null,
        label: category.label,
        description: category.description,
        tags: this.stringArray(category.tags),
        status: category.status,
        position: category.position,
        isVisible: category.isVisible,
        translations: this.translationMap(category.translations),
      })),
      products: products.map((product) => ({
        sku: product.sku,
        slug: product.slug,
        categorySlug: product.category?.slug ?? '',
        name: product.name,
        description: product.description,
        priceCents: product.priceCents,
        stock: product.stock,
        isActive: product.isActive,
        availability: product.availability,
        availableImmediately: product.availableImmediately,
        supportsFoundation: product.supportsFoundation,
        tags: this.stringArray(product.tags),
        translations: this.translationMap(product.translations),
        media: product.media,
      })),
    };
  }

  async updateCategory(slug: string, body: unknown) {
    const input = body as any;
    const category = await this.prisma.productCategory.findUniqueOrThrow({ where: { slug } });
    const parentId = await this.resolveCategoryId(undefined, input.parentSlug);
    await this.prisma.productCategory.update({
      where: { id: category.id },
      data: {
        parentId,
        slug: input.slug ?? slug,
        label: input.label ?? category.label,
        description: input.description ?? null,
        tags: this.stringArray(input.tags),
        status: input.status ?? category.status,
        position: Number(input.position ?? category.position),
        isVisible: input.isVisible ?? true,
      },
    });
    await this.saveCategoryTranslations(category.id, input.translations ?? {});
    return { ok: true };
  }

  async createCategory(body: unknown) {
    const input = body as any;
    const category = await this.prisma.productCategory.create({
      data: {
        parentId: await this.resolveCategoryId(input.parentId, input.parentSlug),
        slug: input.slug,
        label: input.label ?? input.slug,
        description: input.description ?? null,
        tags: this.stringArray(input.tags),
        status: input.status ?? 'ACTIVE',
        position: Number(input.position ?? 0),
        isVisible: input.isVisible ?? true,
      },
    });
    await this.saveCategoryTranslations(category.id, input.translations ?? {});
    return { ok: true, id: category.id };
  }

  async deleteCategory(slug: string) {
    await this.prisma.productCategory.delete({ where: { slug } });
    return { ok: true };
  }

  async updateProduct(sku: string, body: unknown) {
    const input = body as any;
    const product = await this.prisma.product.findUniqueOrThrow({ where: { sku } });
    await this.prisma.product.update({
      where: { id: product.id },
      data: {
        slug: input.slug ?? product.slug,
        categoryId: await this.resolveCategoryId(undefined, input.categorySlug),
        name: input.name ?? product.name,
        description: input.description ?? null,
        priceCents: Number(input.priceCents ?? product.priceCents),
        stock: Number(input.stock ?? product.stock),
        isActive: input.isActive ?? true,
        availability: input.availability ?? product.availability,
        availableImmediately: input.availableImmediately ?? product.availableImmediately,
        supportsFoundation: input.supportsFoundation ?? product.supportsFoundation,
        tags: this.stringArray(input.tags),
      },
    });
    await this.saveProductRelations(product.id, input);
    return { ok: true };
  }

  async createProduct(body: unknown) {
    const input = body as any;
    const product = await this.prisma.product.create({
      data: {
        sku: input.sku,
        slug: input.slug ?? input.sku,
        categoryId: await this.resolveCategoryId(undefined, input.categorySlug),
        name: input.name ?? input.sku,
        description: input.description ?? null,
        priceCents: Number(input.priceCents ?? 0),
        stock: Number(input.stock ?? 0),
        isActive: input.isActive ?? true,
        availability: input.availability ?? 'AVAILABLE',
        availableImmediately: input.availableImmediately ?? false,
        supportsFoundation: input.supportsFoundation ?? false,
        tags: this.stringArray(input.tags),
      },
    });
    await this.saveProductRelations(product.id, input);
    return { ok: true, id: product.id };
  }

  async deleteProduct(sku: string) {
    await this.prisma.product.delete({ where: { sku } });
    return { ok: true };
  }

  private mapProduct(product: any, language: string, userId = '') {
    const translation = this.pickTranslation(product.translations ?? [], language);
    const media = product.media ?? [];
    const shortMedia = media.filter((entry: any) => entry.usage === 'SHORT' || entry.usage === 'BOTH');
    const longMedia = media.filter((entry: any) => entry.usage === 'LONG' || entry.usage === 'BOTH');
    const image = shortMedia[0] ?? media[0] ?? { src: 'assets/products/hay.png', alt: translation?.name ?? product.name };
    const gallery = longMedia.length ? longMedia : shortMedia.length ? shortMedia : media;

    return {
      id: product.sku,
      name: translation?.name ?? product.name,
      description: translation?.description ?? product.description ?? '',
      priceCents: product.priceCents,
      stock: product.stock ?? 0,
      availability: product.availability ?? 'AVAILABLE',
      availableImmediately: Boolean(product.availableImmediately),
      supportsFoundation: Boolean(product.supportsFoundation),
      tags: this.stringArray(product.tags),
      categorySlug: product.category?.slug ?? '',
      categoryLabel: product.category
        ? this.localized(product.category.translations ?? [], language, 'label') ?? product.category.label
        : '',
      image: { ...image, src: this.publicAssetSrc(image.src) },
      gallery: (shortMedia.length ? shortMedia : [image]).map((entry: any) => ({
        ...entry,
        src: this.publicAssetSrc(entry.src),
      })),
      longGallery: (gallery.length ? gallery : [image]).map((entry: any) => ({
        ...entry,
        src: this.publicAssetSrc(entry.src),
      })),
      rating: this.productRating(product.ratings ?? [], userId),
    };
  }

  private productRating(ratings: Array<{ userId: string; value: number }> = [], userId = '') {
    const values = ratings.map((rating) => rating.value);
    return {
      average: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0,
      count: values.length,
      userValue: ratings.find((rating) => rating.userId === userId)?.value ?? null,
    };
  }

  private buildProductCommentTree(comments: any[] = [], userId = '') {
    const mapped = comments.map((comment) => ({
      id: comment.id,
      parentId: comment.parentId ?? null,
      author: comment.author,
      body: comment.body,
      createdAt: comment.createdAt,
      upVotes: (comment.votes ?? []).filter((vote: any) => vote.value > 0).length,
      downVotes: (comment.votes ?? []).filter((vote: any) => vote.value < 0).length,
      userVote: (comment.votes ?? []).find((vote: any) => vote.userId === userId)?.value ?? null,
      replies: [] as any[],
    }));
    const byId = new Map(mapped.map((comment) => [comment.id, comment]));
    const roots: any[] = [];
    for (const comment of mapped) {
      if (comment.parentId && byId.has(comment.parentId)) byId.get(comment.parentId)?.replies.push(comment);
      else roots.push(comment);
    }
    return roots;
  }

  private async requireProduct(id: string) {
    const product = await this.prisma.product.findFirst({ where: { OR: [{ sku: id }, { slug: id }] } });
    if (!product) throw new NotFoundException(`Produkt ${id} nie istnieje.`);
    return product;
  }

  private async requireSession(authorization: string): Promise<{ id: string; username: string; role: 'admin' | 'user' }> {
    if (!authorization.startsWith('Bearer ')) throw new UnauthorizedException('Zaloguj się, aby wykonać tę operację.');
    try {
      const response = await fetch(`${process.env.IDENTITY_API_URL ?? 'http://localhost:3002'}/api/auth/session`, {
        headers: { authorization },
      });
      if (!response.ok) throw new UnauthorizedException('Sesja użytkownika jest nieprawidłowa lub wygasła.');
      return await response.json() as { id: string; username: string; role: 'admin' | 'user' };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Nie udało się potwierdzić sesji użytkownika.');
    }
  }

  private buildCategoryTree(categories: any[], language: string, parentId: number | null = null): any[] {
    return categories
      .filter((category) => category.parentId === parentId)
      .map((category) => ({
        label: this.localized(category.translations, language, 'label') ?? category.label,
        slug: category.slug,
        description: this.localized(category.translations, language, 'description') ?? category.description ?? undefined,
        tags: this.stringArray(category.tags),
        status: category.status === 'FUTURE' ? 'future' : 'active',
        children: this.buildCategoryTree(categories, language, category.id),
      }))
      .map((category) => category.children.length ? category : { ...category, children: undefined });
  }

  private descendantSlugs(categories: any[], category: any): string[] {
    const result = new Set<string>();
    const visit = (node: any) => {
      result.add(node.slug);
      categories.filter((candidate) => candidate.parentId === node.id).forEach(visit);
    };
    visit(category);
    const aliases: Record<string, string[]> = { 'kroliki-siano': ['siano'], 'kroliki-galazki': ['galazki'] };
    [...result].forEach((slug) => aliases[slug]?.forEach((alias) => result.add(alias)));
    return [...result];
  }

  private pickTranslation(translations: any[], language: string): any {
    const normalized = this.isEnglish(language) ? 'en' : 'pl';
    return translations.find((translation) => translation.language === normalized)
      ?? translations.find((translation) => translation.language === 'pl')
      ?? translations[0];
  }

  private localized(translations: any[], language: string, key: string): string | undefined {
    const value = this.pickTranslation(translations, language)?.[key];
    return typeof value === 'string' ? value : undefined;
  }

  private translationMap(translations: any[]): Record<string, any> {
    return translations.reduce((result, translation) => {
      result[translation.language] = translation;
      return result;
    }, {});
  }

  private async resolveCategoryId(parentId?: number | null, slug?: string | null): Promise<number | null> {
    if (parentId) return parentId;
    if (!slug) return null;
    return (await this.prisma.productCategory.findUnique({ where: { slug } }))?.id ?? null;
  }

  private async saveCategoryTranslations(categoryId: number, translations: Record<string, any>): Promise<void> {
    for (const [language, translation] of Object.entries(translations)) {
      await this.prisma.productCategoryTranslation.upsert({
        where: { categoryId_language: { categoryId, language } },
        update: { label: translation.label ?? '', eyebrow: translation.eyebrow ?? null, description: translation.description ?? null },
        create: { categoryId, language, label: translation.label ?? '', eyebrow: translation.eyebrow ?? null, description: translation.description ?? null },
      });
    }
  }

  private async saveProductRelations(productId: number, input: any): Promise<void> {
    for (const [language, translation] of Object.entries<any>(input.translations ?? {})) {
      await this.prisma.productTranslation.upsert({
        where: { productId_language: { productId, language } },
        update: {
          name: translation.name ?? input.name ?? '',
          description: translation.description ?? null,
          longDescription: translation.longDescription ?? null,
          properties: translation.properties ?? [],
        },
        create: {
          productId,
          language,
          name: translation.name ?? input.name ?? '',
          description: translation.description ?? null,
          longDescription: translation.longDescription ?? null,
          properties: translation.properties ?? [],
        },
      });
    }
    await this.prisma.productMedia.deleteMany({ where: { productId } });
    if (input.media?.length) {
      await this.prisma.productMedia.createMany({
        data: input.media.map((media: any, position: number) => ({
          productId,
          src: media.src,
          alt: media.alt ?? input.name ?? '',
          usage: media.usage ?? 'BOTH',
          position: media.position ?? position,
        })),
      });
    }
  }

  private isEnglish(language: string): boolean {
    return language.toLowerCase().startsWith('en');
  }

  private stringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return [...new Set(value.map((entry) => String(entry).trim()).filter(Boolean))];
  }

  private normalizeSearchText(value: unknown): string {
    return String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('pl')
      .trim();
  }

  private productSearchScore(product: any, query: string, language: string): number {
    const translation = this.pickTranslation(product.translations ?? [], language);
    const category = product.category;
    const categoryTranslation = category ? this.pickTranslation(category.translations ?? [], language) : null;
    const fields: Array<{ value: unknown; weight: number }> = [
      { value: translation?.name ?? product.name, weight: 120 },
      { value: product.name, weight: 105 },
      { value: product.sku, weight: 80 },
      { value: product.slug, weight: 70 },
      ...this.stringArray(product.tags).map((value) => ({ value, weight: 100 })),
      { value: categoryTranslation?.label ?? category?.label, weight: 75 },
      { value: category?.slug, weight: 60 },
      ...this.stringArray(category?.tags).map((value) => ({ value, weight: 80 })),
      { value: translation?.description ?? product.description, weight: 35 },
      { value: translation?.longDescription, weight: 25 },
      ...this.stringArray(translation?.properties).map((value) => ({ value, weight: 55 })),
      { value: product.availability === 'AVAILABLE' ? 'dostępny available' : 'niedostępny unavailable', weight: 45 },
      { value: product.availableImmediately ? 'dostępny od ręki available immediately' : '', weight: 50 },
      { value: product.supportsFoundation ? 'wspiera fundację supports foundation' : '', weight: 50 },
    ];

    return fields.reduce((score, field) => {
      const value = this.normalizeSearchText(field.value);
      if (!value) return score;
      if (value === query) return score + field.weight * 2;
      if (value.startsWith(query)) return score + Math.round(field.weight * 1.5);
      return value.includes(query) ? score + field.weight : score;
    }, 0);
  }

  private publicAssetSrc(src: string): string {
    if (/^(?:https?:)?\/\//.test(src) || src.startsWith('data:') || src.startsWith('blob:')) {
      return src;
    }

    return src.startsWith('/') ? src : `/${src}`;
  }
}
