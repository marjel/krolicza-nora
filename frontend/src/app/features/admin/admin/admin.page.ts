import { Component, TemplateRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';

import { ConfirmationService } from '../../../core/confirmation.service';
import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { LanguageStore } from '../../../core/language.store';
import { NotificationService } from '../../../core/notification.service';
import {
  AdminApiService,
  AdminAsset,
  AdminAssetFolder,
  AdminArticleComment,
  AdminCategory,
  AdminMedia,
  AdminPage,
  AdminPageSection,
  AdminProduct,
  AdminSnapshot,
  AdminTranslation,
} from './admin-api.service';
import { AdminBlogEditorComponent } from '../admin-blog-editor/admin-blog-editor.component';
import { AdminContentEditorComponent } from '../admin-content-editor/admin-content-editor.component';
import { ContentPageOption, FolderOption } from './admin-view.models';
import { RichTextEditorComponent } from '../../../shared/rich-text-editor/rich-text-editor.component';
import {
  ImageLibraryDialogComponent,
  ImageLibraryDialogData,
} from '../../../shared/image-library-dialog/image-library-dialog.component';

const LANGUAGES = ['pl', 'en'] as const;
const CONTENT_PAGE_TEMPLATES = new Set(['home', 'foundation', 'contact', 'page']);
const ADMIN_LABELS = {
  pl: {
    pages: 'Strony',
    shop: 'Sklep',
    blog: 'Blog',
  },
  en: {
    pages: 'Pages',
    shop: 'Shop',
    blog: 'Blog',
  },
} as const;

interface CategoryOption {
  depth: number;
  label: string;
  slug: string;
}

function emptyTranslation(): AdminTranslation {
  return {
    body: '',
    description: '',
    eyebrow: '',
    label: '',
    longDescription: '',
    shortBody: '',
    longBody: '',
    name: '',
    properties: [],
    title: '',
  };
}

@Component({
  selector: 'app-admin-page',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTabsModule, RichTextEditorComponent, AdminBlogEditorComponent, AdminContentEditorComponent],
  templateUrl: './admin.page.html',
})
export class AdminPageComponent {
  private readonly adminApi = inject(AdminApiService);
  private readonly cmsRefresh = inject(CmsRefreshService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly dialog = inject(MatDialog);
  private readonly language = inject(LanguageStore);
  private readonly notifications = inject(NotificationService);

  protected readonly snapshot = signal<AdminSnapshot | null>(null);
  protected readonly selectedPageSlug = signal<string | null>(null);
  protected readonly selectedArticleSlug = signal<string | null>(null);
  protected readonly selectedCategorySlug = signal<string | null>(null);
  protected readonly selectedProductSku = signal<string | null>(null);
  protected readonly status = signal('');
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
  protected readonly newAssetFile = signal<File | null>(null);

  protected readonly contentPages = computed(() => this.snapshot()?.pages.filter((page) => CONTENT_PAGE_TEMPLATES.has(page.template)) ?? []);
  protected readonly contentPageOptions = computed(() => this.buildContentPageOptions(this.contentPages()));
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
  protected readonly selectedArticleComments = computed(() =>
    (this.snapshot()?.articleComments ?? []).filter((comment) => comment.articleSlug === this.selectedArticle()?.slug),
  );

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
  protected readonly adminLabels = computed(() => ADMIN_LABELS[this.language.activeLanguage()]);

  constructor() {
    this.reload();
  }

  protected reload(selection: { pageSlugToSelect?: string; articleSlugToSelect?: string; categorySlugToSelect?: string; productSkuToSelect?: string } = {}): void {
    this.status.set('');
    this.adminApi.getSnapshot().subscribe({
      next: (snapshot) => {
        const normalizedSnapshot = this.normalizeSnapshot(snapshot);
        const pages = normalizedSnapshot.pages.filter((page) => CONTENT_PAGE_TEMPLATES.has(page.template));
        const articles = normalizedSnapshot.pages.filter((page) => page.template === 'article');

        this.snapshot.set(normalizedSnapshot);
        this.selectedPageSlug.set(selection.pageSlugToSelect ?? this.selectedPageSlug() ?? pages[0]?.slug ?? null);
        this.selectedArticleSlug.set(selection.articleSlugToSelect ?? this.selectedArticleSlug() ?? articles[0]?.slug ?? null);
        this.selectedCategorySlug.set(selection.categorySlugToSelect ?? this.selectedCategorySlug() ?? normalizedSnapshot.categories[0]?.slug ?? null);
        this.selectedProductSku.set(selection.productSkuToSelect ?? this.selectedProductSku() ?? normalizedSnapshot.products[0]?.sku ?? null);
        this.status.set(normalizedSnapshot.error ?? '');
      },
      error: () => this.status.set('Nie udalo sie pobrac danych CMS. Sprawdz backend i DATABASE_URL.'),
    });
  }

  protected savePage(page: AdminPage): void {
    const kind = page.template === 'article' ? 'artykuł' : 'stronę';
    this.confirmation.confirm({
      title: `Zapisać ${kind}?`,
      message: `Czy chcesz zapisać zmiany w ${kind === 'artykuł' ? 'artykule' : 'stronie'} „${page.translations['pl']?.title || page.slug}”?`,
    }).subscribe((confirmed) => {
      if (!confirmed) return;
      this.status.set(`Zapis strony ${page.slug}...`);
      this.adminApi.savePage(page).subscribe({
        next: () => {
          this.cmsRefresh.notifyContentChanged();
          this.reportSuccess(`Zapisano ${kind} „${page.translations['pl']?.title || page.slug}”.`);
        },
        error: () => this.reportError(`Nie udało się zapisać ${kind === 'artykuł' ? 'artykułu' : 'strony'} „${page.slug}”.`),
      });
    });
  }

  protected saveCategory(category: AdminCategory): void {
    this.confirmation.confirm({
      title: 'Zapisać kategorię?',
      message: `Czy chcesz zapisać zmiany w kategorii „${category.translations['pl']?.label || category.label}”?`,
    }).subscribe((confirmed) => {
      if (!confirmed) return;
      this.status.set(`Zapis kategorii ${category.slug}...`);
      this.adminApi.saveCategory(category).subscribe({
        next: () => this.reportSuccess(`Zapisano kategorię „${category.translations['pl']?.label || category.label}”.`),
        error: () => this.reportError(`Nie udało się zapisać kategorii „${category.slug}”.`),
      });
    });
  }

  protected saveProduct(product: AdminProduct): void {
    this.confirmation.confirm({
      title: 'Zapisać produkt?',
      message: `Czy chcesz zapisać zmiany w produkcie „${product.translations['pl']?.name || product.name}”?`,
    }).subscribe((confirmed) => {
      if (!confirmed) return;
      this.status.set(`Zapis produktu ${product.sku}...`);
      this.adminApi.saveProduct(product).subscribe({
        next: () => this.reportSuccess(`Zapisano produkt „${product.translations['pl']?.name || product.name}”.`),
        error: () => this.reportError(`Nie udało się zapisać produktu „${product.sku}”.`),
      });
    });
  }

  protected addProductMedia(product: AdminProduct): void {
    product.media.push(this.emptyMedia('BOTH'));
  }

  protected addProductMediaFromAsset(product: AdminProduct, asset: AdminAsset, usage: 'SHORT' | 'LONG' | 'BOTH'): void {
    product.media.push(this.mediaFromAsset(asset, usage));
  }

  protected openProductImageLibrary(product: AdminProduct, usage: 'SHORT' | 'LONG' | 'BOTH'): void {
    const usageLabel = usage === 'BOTH' ? 'short i long' : usage.toLowerCase();
    this.openImageLibrary(`Dodaj obraz produktu (${usageLabel})`, (asset) => this.addProductMediaFromAsset(product, asset, usage));
  }

  protected openAssetLibrary(template: TemplateRef<unknown>): void {
    this.dialog.open(template, {
      width: 'min(88rem, calc(100vw - 2rem))',
      maxHeight: 'calc(100vh - 2rem)',
      autoFocus: 'first-tabbable',
      restoreFocus: true,
    });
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
      this.reportWarning('Podaj slug nowej strony.');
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
        this.reload({ pageSlugToSelect: slug });
        this.reportSuccess(`Utworzono stronę „${slug}”.`);
      },
      error: () => this.reportError(`Nie udało się utworzyć strony „${slug}”.`),
    });
  }

  protected createArticle(): void {
    const slug = this.newArticleSlug().trim();

    if (!slug) {
      this.reportWarning('Podaj slug nowego artykułu.');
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
        this.reload({ articleSlugToSelect: slug });
        this.reportSuccess(`Utworzono artykuł „${slug}”.`);
      },
      error: () => this.reportError(`Nie udało się utworzyć artykułu „${slug}”.`),
    });
  }

  protected selectArticle(slug: string): void {
    this.selectedArticleSlug.set(slug);
  }

  protected useArticleShortImage(article: AdminPage, asset: AdminAsset): void {
    article.shortImageSrc = asset.src;
    article.shortImageAlt = asset.alt ?? asset.name;
  }

  protected openArticleShortImageLibrary(article: AdminPage): void {
    this.openImageLibrary('Wybierz obraz kafelka artykułu', (asset) => this.useArticleShortImage(article, asset));
  }

  protected openArticleLongImageLibrary(article: AdminPage, language: string): void {
    this.openImageLibrary('Dodaj obraz do pełnej treści artykułu', (asset) => this.addAssetToArticleLong(article, language, asset));
  }

  protected addAssetToArticleLong(article: AdminPage, language: string, asset: AdminAsset): void {
    const translation = article.translations[language];
    const imageHtml = `<figure class="image"><img src="${asset.src}" alt="${asset.alt ?? asset.name}"></figure>`;
    translation.longBody = `${translation.longBody ?? ''}${imageHtml}`;
  }

  protected moderateComment(comment: AdminArticleComment, status: AdminArticleComment['status']): void {
    this.adminApi.moderateArticleComment(comment.id, status).subscribe({
      next: () => {
        comment.status = status;
        this.cmsRefresh.notifyContentChanged();
        this.reportSuccess(`Zmieniono status komentarza na ${status}.`);
      },
      error: () => this.reportError('Nie udało się zmienić statusu komentarza.'),
    });
  }

  protected createCategory(): void {
    const slug = this.newCategorySlug().trim();

    if (!slug) {
      this.reportWarning('Podaj slug nowej kategorii.');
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
        this.reload({ categorySlugToSelect: slug });
        this.reportSuccess(`Utworzono kategorię „${slug}”.`);
      },
      error: () => this.reportError(`Nie udało się utworzyć kategorii „${slug}”.`),
    });
  }

  protected createProduct(): void {
    const sku = this.newProductSku().trim();

    if (!sku) {
      this.reportWarning('Podaj SKU nowego produktu.');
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
        this.reload({ productSkuToSelect: sku });
        this.reportSuccess(`Utworzono produkt „${sku}”.`);
      },
      error: () => this.reportError(`Nie udało się utworzyć produktu „${sku}”.`),
    });
  }

  protected createFolder(): void {
    const slug = this.newFolderSlug().trim();

    if (!slug) {
      this.reportWarning('Podaj slug folderu.');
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
        this.reportSuccess(`Utworzono folder „${slug}”.`);
      },
      error: () => this.reportError(`Nie udało się utworzyć folderu „${slug}”.`),
    });
  }

  protected createAsset(): void {
    const src = this.newAssetSrc().trim();

    if (!src) {
      this.reportWarning('Podaj URL albo ścieżkę obrazka.');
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
        this.reportSuccess('Dodano obrazek do biblioteki.');
      },
      error: () => this.reportError('Nie udało się dodać obrazka.'),
    });
  }

  protected selectAssetFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.newAssetFile.set(file);

    if (file && !this.newAssetName().trim()) {
      this.newAssetName.set(file.name.replace(/\.[^.]+$/, ''));
    }
  }

  protected uploadAsset(): void {
    const file = this.newAssetFile();

    if (!file) {
      this.reportWarning('Wybierz obraz z dysku.');
      return;
    }

    this.status.set('Przesyłanie obrazka...');
    this.adminApi.uploadAsset(file, {
      name: this.newAssetName().trim(),
      alt: this.newAssetAlt().trim(),
      folderSlug: this.newAssetFolderSlug(),
    }).subscribe({
      next: () => {
        this.newAssetFile.set(null);
        this.newAssetName.set('');
        this.newAssetAlt.set('');
        this.reload();
        this.reportSuccess('Dodano obraz z dysku do biblioteki.');
      },
      error: () => this.reportError('Nie udało się przesłać obrazka.'),
    });
  }

  protected saveAsset(asset: AdminAsset): void {
    this.confirmation.confirm({
      title: 'Zapisać obrazek?',
      message: `Czy chcesz zapisać metadane obrazka „${asset.name}”?`,
    }).subscribe((confirmed) => {
      if (!confirmed) return;
      this.status.set(`Zapis obrazka ${asset.name}...`);
      this.adminApi.saveAsset(asset).subscribe({
        next: () => this.reportSuccess(`Zapisano obrazek „${asset.name}”.`),
        error: () => this.reportError(`Nie udało się zapisać obrazka „${asset.name}”.`),
      });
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

  protected openSectionImageLibrary(section: AdminPageSection): void {
    this.openImageLibrary('Dodaj obraz do sekcji', (asset) => this.addSectionMediaFromAsset(section, asset));
  }

  protected removeSectionMedia(section: AdminPageSection, index: number): void {
    section.media.splice(index, 1);
  }

  private normalizeSnapshot(snapshot: AdminSnapshot): AdminSnapshot {
    return {
      ...snapshot,
      pages: snapshot.pages.map((page) => ({
        ...page,
        shortImageSrc: page.shortImageSrc ?? null,
        shortImageAlt: page.shortImageAlt ?? null,
        shortImagePosition: page.shortImagePosition ?? 'TOP',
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
      articleComments: snapshot.articleComments ?? [],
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
      (normalizedTranslations, language) => {
        const translation = { ...emptyTranslation(), ...(translations[language] ?? {}) };

        if (!translation.longBody && translation.body) {
          translation.longBody = translation.body;
        }

        return {
          ...normalizedTranslations,
          [language]: translation,
        };
      },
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

  private buildContentPageOptions(pages: AdminPage[]): ContentPageOption[] {
    const pageBySlug = new Map(pages.map((page) => [page.slug, page]));
    const options: ContentPageOption[] = [];
    const added = new Set<string>();
    const groups = [
      { root: 'home', children: ['misja', 'zwierzaki-na-tymczasie', 'media-spolecznosciowe', 'wideo'] },
      { root: 'fundacja', children: ['o-fundacji', 'statut', 'adopcje'] },
    ];

    const append = (slug: string, depth: number) => {
      const page = pageBySlug.get(slug);
      if (!page || added.has(slug)) return;

      options.push({
        depth,
        label: page.translations['pl']?.title || page.slug,
        page,
      });
      added.add(slug);
    };

    for (const group of groups) {
      append(group.root, 0);
      group.children.forEach((slug) => append(slug, 1));
    }

    pages
      .filter((page) => !added.has(page.slug))
      .sort((first, second) => first.slug.localeCompare(second.slug))
      .forEach((page) => append(page.slug, 0));

    return options;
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

  private reportSuccess(message: string): void {
    this.status.set(message);
    this.notifications.success(message);
  }

  private reportError(message: string): void {
    this.status.set(message);
    this.notifications.error(message);
  }

  private reportWarning(message: string): void {
    this.status.set(message);
    this.notifications.warning(message);
  }

  private openImageLibrary(title: string, onSelected: (asset: AdminAsset) => void): void {
    const assets = this.snapshot()?.assets ?? [];

    if (!assets.length) {
      this.reportWarning('Biblioteka obrazków jest pusta.');
      return;
    }

    this.dialog.open<ImageLibraryDialogComponent, ImageLibraryDialogData, AdminAsset>(ImageLibraryDialogComponent, {
      data: { title, assets },
      width: 'min(70rem, calc(100vw - 2rem))',
      maxHeight: 'calc(100vh - 2rem)',
      autoFocus: 'first-tabbable',
      restoreFocus: true,
    }).afterClosed().subscribe((asset) => {
      if (asset) onSelected(asset);
    });
  }
}
