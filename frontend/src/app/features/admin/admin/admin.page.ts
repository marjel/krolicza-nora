import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';

import {
  AdminApiService,
  AdminAsset,
  AdminAssetFolder,
  AdminCategory,
  AdminMedia,
  AdminPage,
  AdminPageSection,
  AdminProduct,
  AdminSnapshot,
  AdminTranslation,
} from './admin-api.service';

const LANGUAGES = ['pl', 'en'] as const;
const CONTENT_PAGE_TEMPLATES = new Set(['home', 'foundation', 'contact']);

interface CategoryOption {
  depth: number;
  label: string;
  slug: string;
}

interface FolderOption {
  depth: number;
  name: string;
  slug: string;
}

function emptyTranslation(): AdminTranslation {
  return {
    body: '',
    description: '',
    eyebrow: '',
    label: '',
    longDescription: '',
    name: '',
    properties: [],
    title: '',
  };
}

@Component({
  selector: 'app-admin-page',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTabsModule],
  templateUrl: './admin.page.html',
})
export class AdminPageComponent {
  private readonly adminApi = inject(AdminApiService);

  protected readonly snapshot = signal<AdminSnapshot | null>(null);
  protected readonly selectedPageSlug = signal<string | null>(null);
  protected readonly selectedArticleSlug = signal<string | null>(null);
  protected readonly selectedCategorySlug = signal<string | null>(null);
  protected readonly selectedProductSku = signal<string | null>(null);
  protected readonly status = signal('Ladowanie danych CMS...');
  protected readonly languages = LANGUAGES;
  protected readonly newContentSlug = signal('');
  protected readonly newContentTemplate = signal('page');
  protected readonly newArticleSlug = signal('');
  protected readonly newCategorySlug = signal('');
  protected readonly newCategoryParentSlug = signal<string | null>(null);
  protected readonly newProductSku = signal('');
  protected readonly newProductCategorySlug = signal<string | null>(null);
  protected readonly newFolderSlug = signal('');
  protected readonly newFolderName = signal('');
  protected readonly newFolderParentSlug = signal<string | null>(null);
  protected readonly newAssetName = signal('');
  protected readonly newAssetSrc = signal('');
  protected readonly newAssetAlt = signal('');
  protected readonly newAssetFolderSlug = signal<string | null>('produkty');

  protected readonly contentPages = computed(() => this.snapshot()?.pages.filter((page) => CONTENT_PAGE_TEMPLATES.has(page.template)) ?? []);
  protected readonly articlePages = computed(() => this.snapshot()?.pages.filter((page) => page.template === 'article') ?? []);
  protected readonly shopPage = computed(() => this.snapshot()?.pages.find((page) => page.template === 'shop'));
  protected readonly blogPage = computed(() => this.snapshot()?.pages.find((page) => page.template === 'blog'));
  protected readonly categoryOptions = computed(() => this.buildCategoryOptions(this.snapshot()?.categories ?? []));
  protected readonly folderOptions = computed(() => this.buildFolderOptions(this.snapshot()?.assetFolders ?? []));
  protected readonly assetsByFolder = computed(() => {
    const folders = this.snapshot()?.assetFolders ?? [];
    const assets = this.snapshot()?.assets ?? [];

    return folders.map((folder) => ({
      folder,
      assets: assets.filter((asset) => asset.folderId === folder.id),
    }));
  });
  protected readonly rootAssets = computed(() => (this.snapshot()?.assets ?? []).filter((asset) => !asset.folderId));

  protected readonly selectedPage = computed(() =>
    this.contentPages().find((page) => page.slug === this.selectedPageSlug()) ?? this.contentPages()[0],
  );
  protected readonly selectedArticle = computed(() =>
    this.articlePages().find((page) => page.slug === this.selectedArticleSlug()) ?? this.articlePages()[0],
  );
  protected readonly selectedCategory = computed(() =>
    this.snapshot()?.categories.find((category) => category.slug === this.selectedCategorySlug()) ?? this.snapshot()?.categories[0],
  );
  protected readonly selectedProduct = computed(() =>
    this.snapshot()?.products.find((product) => product.sku === this.selectedProductSku()) ?? this.snapshot()?.products[0],
  );

  constructor() {
    this.reload();
  }

  protected reload(): void {
    this.status.set('Ladowanie danych CMS...');
    this.adminApi.getSnapshot().subscribe({
      next: (snapshot) => {
        const normalizedSnapshot = this.normalizeSnapshot(snapshot);
        const pages = normalizedSnapshot.pages.filter((page) => CONTENT_PAGE_TEMPLATES.has(page.template));
        const articles = normalizedSnapshot.pages.filter((page) => page.template === 'article');

        this.snapshot.set(normalizedSnapshot);
        this.selectedPageSlug.set(pages[0]?.slug ?? null);
        this.selectedArticleSlug.set(articles[0]?.slug ?? null);
        this.selectedCategorySlug.set(normalizedSnapshot.categories[0]?.slug ?? null);
        this.selectedProductSku.set(normalizedSnapshot.products[0]?.sku ?? null);
        this.status.set(normalizedSnapshot.error ?? 'Dane CMS gotowe do edycji.');
      },
      error: () => this.status.set('Nie udalo sie pobrac danych CMS. Sprawdz backend i DATABASE_URL.'),
    });
  }

  protected savePage(page: AdminPage): void {
    this.status.set(`Zapis strony ${page.slug}...`);
    this.adminApi.savePage(page).subscribe({
      next: () => this.status.set(`Zapisano strone ${page.slug}.`),
      error: () => this.status.set(`Nie udalo sie zapisac strony ${page.slug}.`),
    });
  }

  protected saveCategory(category: AdminCategory): void {
    this.status.set(`Zapis kategorii ${category.slug}...`);
    this.adminApi.saveCategory(category).subscribe({
      next: () => this.status.set(`Zapisano kategorie ${category.slug}.`),
      error: () => this.status.set(`Nie udalo sie zapisac kategorii ${category.slug}.`),
    });
  }

  protected saveProduct(product: AdminProduct): void {
    this.status.set(`Zapis produktu ${product.sku}...`);
    this.adminApi.saveProduct(product).subscribe({
      next: () => this.status.set(`Zapisano produkt ${product.sku}.`),
      error: () => this.status.set(`Nie udalo sie zapisac produktu ${product.sku}.`),
    });
  }

  protected addProductMedia(product: AdminProduct): void {
    product.media.push(this.emptyMedia('BOTH'));
  }

  protected addProductMediaFromAsset(product: AdminProduct, asset: AdminAsset, usage: 'SHORT' | 'LONG' | 'BOTH'): void {
    product.media.push(this.mediaFromAsset(asset, usage));
  }

  protected removeProductMedia(product: AdminProduct, index: number): void {
    product.media.splice(index, 1);
  }

  protected isInvalidParent(category: AdminCategory, option: CategoryOption): boolean {
    return option.slug === category.slug || this.isDescendant(option.slug, category.slug);
  }

  protected optionLabel(option: CategoryOption): string {
    return `${'-- '.repeat(option.depth)}${option.label}`;
  }

  protected folderOptionLabel(option: FolderOption): string {
    return `${'-- '.repeat(option.depth)}${option.name}`;
  }

  protected createContentPage(): void {
    const slug = this.newContentSlug().trim();
    const template = this.newContentTemplate().trim() || 'page';

    if (!slug) {
      this.status.set('Podaj slug nowej strony.');
      return;
    }

    this.status.set(`Tworzenie strony ${slug}...`);
    this.adminApi.createPage({
      slug,
      template,
      translations: this.defaultTranslations(slug),
      sections: [],
    }).subscribe({
      next: () => {
        this.newContentSlug.set('');
        this.reload();
        this.selectedPageSlug.set(slug);
        this.status.set(`Utworzono strone ${slug}.`);
      },
      error: () => this.status.set(`Nie udalo sie utworzyc strony ${slug}.`),
    });
  }

  protected createArticle(): void {
    const slug = this.newArticleSlug().trim();

    if (!slug) {
      this.status.set('Podaj slug nowego artykulu.');
      return;
    }

    this.status.set(`Tworzenie artykulu ${slug}...`);
    this.adminApi.createArticle({
      slug,
      translations: this.defaultTranslations(slug),
      sections: [],
    }).subscribe({
      next: () => {
        this.newArticleSlug.set('');
        this.reload();
        this.selectedArticleSlug.set(slug);
        this.status.set(`Utworzono artykul ${slug}.`);
      },
      error: () => this.status.set(`Nie udalo sie utworzyc artykulu ${slug}.`),
    });
  }

  protected createCategory(): void {
    const slug = this.newCategorySlug().trim();

    if (!slug) {
      this.status.set('Podaj slug nowej kategorii.');
      return;
    }

    this.status.set(`Tworzenie kategorii ${slug}...`);
    this.adminApi.createCategory({
      slug,
      label: slug,
      parentSlug: this.newCategoryParentSlug(),
      status: 'ACTIVE',
      isVisible: true,
      translations: {
        pl: { ...emptyTranslation(), label: slug },
        en: { ...emptyTranslation(), label: slug },
      },
    }).subscribe({
      next: () => {
        this.newCategorySlug.set('');
        this.newCategoryParentSlug.set(null);
        this.reload();
        this.selectedCategorySlug.set(slug);
        this.status.set(`Utworzono kategorie ${slug}.`);
      },
      error: () => this.status.set(`Nie udalo sie utworzyc kategorii ${slug}.`),
    });
  }

  protected createProduct(): void {
    const sku = this.newProductSku().trim();

    if (!sku) {
      this.status.set('Podaj SKU nowego produktu.');
      return;
    }

    this.status.set(`Tworzenie produktu ${sku}...`);
    this.adminApi.createProduct({
      sku,
      slug: sku,
      categorySlug: this.newProductCategorySlug() ?? undefined,
      name: sku,
      description: '',
      priceCents: 0,
      stock: 0,
      isActive: true,
      translations: {
        pl: { ...emptyTranslation(), name: sku },
        en: { ...emptyTranslation(), name: sku },
      },
      media: [],
    }).subscribe({
      next: () => {
        this.newProductSku.set('');
        this.newProductCategorySlug.set(null);
        this.reload();
        this.selectedProductSku.set(sku);
        this.status.set(`Utworzono produkt ${sku}.`);
      },
      error: () => this.status.set(`Nie udalo sie utworzyc produktu ${sku}.`),
    });
  }

  protected createFolder(): void {
    const slug = this.newFolderSlug().trim();

    if (!slug) {
      this.status.set('Podaj slug folderu.');
      return;
    }

    this.status.set(`Tworzenie folderu ${slug}...`);
    this.adminApi.createAssetFolder({
      slug,
      name: this.newFolderName().trim() || slug,
      parentSlug: this.newFolderParentSlug(),
    }).subscribe({
      next: () => {
        this.newFolderSlug.set('');
        this.newFolderName.set('');
        this.newFolderParentSlug.set(null);
        this.reload();
        this.status.set(`Utworzono folder ${slug}.`);
      },
      error: () => this.status.set(`Nie udalo sie utworzyc folderu ${slug}.`),
    });
  }

  protected createAsset(): void {
    const src = this.newAssetSrc().trim();

    if (!src) {
      this.status.set('Podaj URL albo sciezke obrazka.');
      return;
    }

    this.status.set('Dodawanie obrazka...');
    this.adminApi.createAsset({
      name: this.newAssetName().trim() || src,
      src,
      alt: this.newAssetAlt().trim(),
      kind: 'IMAGE',
      folderSlug: this.newAssetFolderSlug(),
    }).subscribe({
      next: () => {
        this.newAssetName.set('');
        this.newAssetSrc.set('');
        this.newAssetAlt.set('');
        this.reload();
        this.status.set('Dodano obrazek do biblioteki.');
      },
      error: () => this.status.set('Nie udalo sie dodac obrazka.'),
    });
  }

  protected saveAsset(asset: AdminAsset): void {
    this.status.set(`Zapis obrazka ${asset.name}...`);
    this.adminApi.saveAsset(asset).subscribe({
      next: () => this.status.set(`Zapisano obrazek ${asset.name}.`),
      error: () => this.status.set(`Nie udalo sie zapisac obrazka ${asset.name}.`),
    });
  }

  protected addSection(page: AdminPage): void {
    const key = `section-${page.sections.length + 1}`;
    page.sections.push({
      key,
      icon: 'image',
      position: page.sections.length,
      translations: this.defaultTranslations(key),
      media: [],
    });
  }

  protected addSectionMedia(section: AdminPageSection): void {
    section.media.push(this.emptyMedia('BOTH'));
  }

  protected addSectionMediaFromAsset(section: AdminPageSection, asset: AdminAsset): void {
    section.media.push(this.mediaFromAsset(asset, 'BOTH'));
  }

  protected removeSectionMedia(section: AdminPageSection, index: number): void {
    section.media.splice(index, 1);
  }

  private normalizeSnapshot(snapshot: AdminSnapshot): AdminSnapshot {
    return {
      ...snapshot,
      pages: snapshot.pages.map((page) => ({
        ...page,
        translations: this.normalizeTranslations(page.translations),
        sections: page.sections.map((section) => ({
          ...section,
          translations: this.normalizeTranslations(section.translations),
          media: (section.media ?? []).map((media) => ({ ...this.emptyMedia('BOTH'), ...media })),
        })),
      })),
      categories: snapshot.categories.map((category) => ({
        ...category,
        parentId: category.parentId ?? null,
        parentSlug: category.parentSlug ?? null,
        translations: this.normalizeTranslations(category.translations),
      })),
      products: snapshot.products.map((product) => ({
        ...product,
        categorySlug: product.categorySlug ?? '',
        translations: this.normalizeTranslations(product.translations),
        media: (product.media ?? []).map((media) => ({ ...this.emptyMedia('BOTH'), ...media, usage: media.usage ?? 'BOTH' })),
      })),
      assets: snapshot.assets ?? [],
      assetFolders: snapshot.assetFolders ?? [],
    };
  }

  private defaultTranslations(slug: string): Record<string, AdminTranslation> {
    return {
      pl: { ...emptyTranslation(), title: slug },
      en: { ...emptyTranslation(), title: slug },
    };
  }

  private normalizeTranslations(translations: Record<string, AdminTranslation> = {}): Record<string, AdminTranslation> {
    return LANGUAGES.reduce<Record<string, AdminTranslation>>(
      (normalizedTranslations, language) => ({
        ...normalizedTranslations,
        [language]: { ...emptyTranslation(), ...(translations[language] ?? {}) },
      }),
      { ...translations },
    );
  }

  private buildCategoryOptions(categories: AdminCategory[]): CategoryOption[] {
    const sortedCategories = [...categories].sort((first, second) => first.position - second.position || first.slug.localeCompare(second.slug));
    const byParent = new Map<number | null, AdminCategory[]>();

    for (const category of sortedCategories) {
      const siblings = byParent.get(category.parentId ?? null) ?? [];
      siblings.push(category);
      byParent.set(category.parentId ?? null, siblings);
    }

    const appendChildren = (parentId: number | null, depth: number): CategoryOption[] =>
      (byParent.get(parentId) ?? []).flatMap((category) => [
        {
          depth,
          label: category.translations['pl']?.label ?? category.label,
          slug: category.slug,
        },
        ...appendChildren(category.id, depth + 1),
      ]);

    return appendChildren(null, 0);
  }

  private buildFolderOptions(folders: AdminAssetFolder[]): FolderOption[] {
    const sortedFolders = [...folders].sort((first, second) => first.position - second.position || first.slug.localeCompare(second.slug));
    const byParent = new Map<number | null, AdminAssetFolder[]>();

    for (const folder of sortedFolders) {
      const siblings = byParent.get(folder.parentId ?? null) ?? [];
      siblings.push(folder);
      byParent.set(folder.parentId ?? null, siblings);
    }

    const appendChildren = (parentId: number | null, depth: number): FolderOption[] =>
      (byParent.get(parentId) ?? []).flatMap((folder) => [
        { depth, name: folder.name, slug: folder.slug },
        ...appendChildren(folder.id, depth + 1),
      ]);

    return appendChildren(null, 0);
  }

  private emptyMedia(usage: 'SHORT' | 'LONG' | 'BOTH'): AdminMedia {
    return {
      src: '',
      alt: '',
      kind: 'IMAGE',
      usage,
    };
  }

  private mediaFromAsset(asset: AdminAsset, usage: 'SHORT' | 'LONG' | 'BOTH'): AdminMedia {
    return {
      assetId: asset.id,
      folderId: asset.folderId ?? null,
      folderSlug: asset.folderSlug ?? null,
      name: asset.name,
      src: asset.src,
      alt: asset.alt ?? asset.name,
      kind: asset.kind ?? 'IMAGE',
      usage,
    };
  }

  private isDescendant(candidateSlug: string, parentSlug: string): boolean {
    const categories = this.snapshot()?.categories ?? [];
    const candidate = categories.find((category) => category.slug === candidateSlug);

    if (!candidate?.parentId) {
      return false;
    }

    const parent = categories.find((category) => category.id === candidate.parentId);
    return parent?.slug === parentSlug || Boolean(parent && this.isDescendant(parent.slug, parentSlug));
  }
}
