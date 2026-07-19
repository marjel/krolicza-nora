import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS, MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { finalize } from 'rxjs';

import { ConfirmationService } from '../../../core/confirmation.service';
import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { NotificationService } from '../../../core/notification.service';
import { ImageLibraryService } from '../../../shared/image-library-dialog/image-library.service';
import { RichTextEditorComponent } from '../../../shared/rich-text-editor/rich-text-editor.component';
import { AdminApiService, AdminCategory, AdminPage, AdminProduct, AdminSnapshot, AdminTranslation } from '../admin/admin-api.service';
import { CmsAsideEditorComponent } from './cms-aside-editor/cms-aside-editor.component';
import { CmsSlideshowEditorComponent } from './cms-slideshow-editor/cms-slideshow-editor.component';
import { CmsEditorDialogData, CmsEntityKind, cleanCmsPath, defaultKindForPath, resolveCmsEntity } from './cms-context.models';
import { buildCmsHierarchy } from './cms-hierarchy';

const LANGUAGES = ['pl', 'en'] as const;

@Component({
  selector: 'app-cms-editor-dialog',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTabsModule, RichTextEditorComponent, CmsAsideEditorComponent, CmsSlideshowEditorComponent],
  templateUrl: './cms-editor-dialog.component.html',
  styleUrl: './cms-editor-dialog.component.css',
  providers: [{ provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: { floatLabel: 'always', subscriptSizing: 'dynamic' } }],
})
export class CmsEditorDialogComponent {
  private readonly adminApi = inject(AdminApiService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly dialogRef = inject(MatDialogRef<CmsEditorDialogComponent>);
  private readonly imageLibrary = inject(ImageLibraryService);
  private readonly notifications = inject(NotificationService);
  private readonly refresh = inject(CmsRefreshService);
  protected readonly data = inject<CmsEditorDialogData>(MAT_DIALOG_DATA);

  protected readonly languages = LANGUAGES;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly snapshot = signal<AdminSnapshot | null>(null);
  protected readonly kind = signal<CmsEntityKind>(this.data.kind ?? defaultKindForPath(this.data.path));
  protected readonly draft = signal<AdminPage | AdminCategory | AdminProduct | null>(null);
  protected readonly parentPath = signal<string>('root');
  protected readonly slideshowEditorOpen = signal(false);
  protected readonly categoryOptions = computed(() => {
    const currentSlug = this.kind() === 'category' && this.data.mode === 'edit'
      ? (this.draft() as AdminCategory | null)?.slug
      : null;
    return (this.snapshot()?.categories ?? []).filter((category) => category.slug !== currentSlug);
  });
  protected readonly categoryHierarchyOptions = computed(() => buildCmsHierarchy(this.categoryOptions()));
  protected readonly menuOptions = computed(() => {
    const currentPath = this.kind() === 'page' && this.data.mode === 'edit' ? cleanCmsPath(this.data.path) : null;
    return (this.snapshot()?.menuItems ?? []).filter((item) => item.area === 'MAIN' && item.path !== currentPath);
  });
  protected readonly menuHierarchyOptions = computed(() => buildCmsHierarchy(this.menuOptions()));
  protected readonly title = computed(() => `${this.data.mode === 'add' ? 'Dodaj' : 'Edytuj'}: ${this.kindLabel(this.kind())}`);

  constructor() {
    this.adminApi.getSnapshot().subscribe({
      next: (snapshot) => {
        this.snapshot.set(snapshot);
        this.initializeDraft(snapshot);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notifications.error('Nie udało się pobrać danych CMS.');
        this.dialogRef.close();
      },
    });
  }

  protected close(): void {
    this.dialogRef.close();
  }

  protected changeKind(kind: CmsEntityKind): void {
    this.kind.set(kind);
    const snapshot = this.snapshot();
    if (snapshot) this.initializeDraft(snapshot);
  }

  protected save(): void {
    const draft = this.draft();
    if (!draft || this.saving()) return;
    if (!this.prepareDraft(draft)) return;

    const action = this.data.mode === 'add' ? 'dodać' : 'zaktualizować';
    this.confirmation.confirm({
      title: this.data.mode === 'add' ? 'Dodać zawartość?' : 'Zaktualizować zawartość?',
      message: `Czy chcesz ${action} „${this.label(draft)}”?`,
    }).subscribe((confirmed) => {
      if (!confirmed) return;

      const request = this.requestFor(draft);
      this.saving.set(true);
      request.pipe(finalize(() => this.saving.set(false))).subscribe({
        next: () => {
          this.refresh.notifyContentChanged();
          this.notifications.success(this.data.mode === 'add' ? 'Dodano zawartość.' : 'Zaktualizowano zawartość.');
          this.dialogRef.close(true);
        },
        error: (error) => this.notifications.error(error?.error?.message || 'Nie udało się zapisać zawartości.'),
      });
    });
  }

  protected categoryLabel(category: AdminCategory): string {
    return category.translations['pl']?.label || category.label;
  }

  protected menuLabel(path: string, label: string): string {
    return `${path === '/' ? 'root / ' : ''}${label}`;
  }

  protected addSection(page: AdminPage): void {
    const usedKeys = new Set(page.sections.map((section) => section.key));
    let number = page.sections.length + 1;
    while (usedKeys.has(`section-${number}`)) number += 1;
    page.sections.push({
      key: `section-${number}`,
      icon: 'article',
      position: page.sections.length,
      area: 'SECTION',
      translations: { pl: this.emptyTranslation(), en: this.emptyTranslation() },
      media: [],
    });
  }

  protected removeSection(page: AdminPage, index: number): void {
    page.sections.splice(index, 1);
  }

  protected addProductMedia(product: AdminProduct): void {
    product.media.push({ src: '', alt: '', kind: 'IMAGE', usage: 'BOTH', position: product.media.length });
  }

  protected toggleSlideshowEditor(): void {
    this.slideshowEditorOpen.update((open) => !open);
  }

  protected hasSlideshow(page: AdminPage): boolean {
    return Boolean(page.slideshow?.length);
  }

  protected chooseProductMedia(product: AdminProduct): void {
    this.imageLibrary.openMany('Wybierz obrazy produktu').subscribe((assets) => {
      if (!assets?.length) return;

      const existingAssetIds = new Set(product.media.map((media) => media.assetId).filter((id): id is number => id != null));
      for (const asset of assets) {
        if (existingAssetIds.has(asset.id)) continue;
        product.media.push({
          assetId: asset.id,
          name: asset.name,
          src: asset.src,
          alt: asset.alt ?? asset.name,
          kind: asset.kind ?? 'IMAGE',
          usage: 'BOTH',
          position: product.media.length,
        });
        existingAssetIds.add(asset.id);
      }
    });
  }

  protected removeProductMedia(product: AdminProduct, index: number): void {
    product.media.splice(index, 1);
    product.media.forEach((media, position) => media.position = position);
  }

  protected moveProductMedia(product: AdminProduct, index: number, direction: -1 | 1): void {
    const target = index + direction;
    if (target < 0 || target >= product.media.length) return;
    [product.media[index], product.media[target]] = [product.media[target], product.media[index]];
    product.media.forEach((media, position) => media.position = position);
  }

  protected listText(values: string[] | null | undefined): string {
    return (values ?? []).join(', ');
  }

  protected updateTags(entity: AdminCategory | AdminProduct, value: string): void {
    entity.tags = this.parseList(value);
  }

  protected updateProperties(translation: AdminTranslation, value: string): void {
    translation.properties = this.parseList(value);
  }

  private initializeDraft(snapshot: AdminSnapshot): void {
    if (this.data.mode === 'edit') {
      const resolved = resolveCmsEntity(snapshot, this.data.path);
      this.kind.set(resolved.kind);
      this.draft.set(resolved.value ? this.normalizeDraft(structuredClone(resolved.value)) : null);
      if (resolved.kind === 'page') {
        const currentItem = snapshot.menuItems.find((item) => item.path === cleanCmsPath(this.data.path));
        const parentItem = currentItem?.parentId
          ? snapshot.menuItems.find((item) => item.id === currentItem.parentId)
          : null;
        this.parentPath.set(parentItem?.path ?? 'root');
      }
      return;
    }

    const cleanPath = cleanCmsPath(this.data.path);
    if (this.kind() === 'category') {
      const parentSlug = cleanPath.startsWith('/kategoria/') ? cleanPath.split('/').at(-1) ?? null : null;
      this.draft.set(this.emptyCategory(parentSlug));
    } else if (this.kind() === 'product') {
      const categorySlug = cleanPath.startsWith('/kategoria/') ? cleanPath.split('/').at(-1) ?? '' : '';
      this.draft.set(this.emptyProduct(categorySlug));
    } else {
      this.parentPath.set(cleanPath === '/blog' || cleanPath.startsWith('/blog/') ? '/blog' : cleanPath);
      this.draft.set(this.emptyPage(cleanPath === '/blog' || cleanPath.startsWith('/blog/') ? 'article' : 'page'));
    }
  }

  private requestFor(draft: AdminPage | AdminCategory | AdminProduct) {
    if (this.kind() === 'category') {
      return this.data.mode === 'add' ? this.adminApi.createCategory(draft as AdminCategory) : this.adminApi.saveCategory(draft as AdminCategory);
    }
    if (this.kind() === 'product') {
      return this.data.mode === 'add' ? this.adminApi.createProduct(draft as AdminProduct) : this.adminApi.saveProduct(draft as AdminProduct);
    }

    const page = draft as AdminPage;
    return this.data.mode === 'add'
      ? this.adminApi.createPage({ ...page, parentPath: this.parentPath() } as AdminPage & { parentPath: string })
      : this.adminApi.savePage({ ...page, parentPath: this.parentPath() });
  }

  private prepareDraft(draft: AdminPage | AdminCategory | AdminProduct): boolean {
    if (this.kind() === 'page') {
      const page = draft as AdminPage;
      this.normalizeSections(page);
      if (this.data.mode !== 'add') return true;
      const title = page.translations['pl']?.title?.trim() ?? '';
      page.slug = page.slug.trim() || this.slugify(title);
      if (!page.slug || !title) {
        this.notifications.warning('Podaj polski tytuł strony. Slug zostanie utworzony automatycznie.');
        return false;
      }
      return true;
    }

    if (this.kind() === 'product') {
      const product = draft as AdminProduct;
      product.tags = this.parseList(this.listText(product.tags));
      product.media.forEach((media, position) => media.position = position);
      if (this.data.mode !== 'add') return true;
      const name = product.translations['pl']?.name?.trim() || product.name.trim();
      product.name = product.name.trim() || name;
      product.slug = product.slug.trim() || this.slugify(name);
      product.sku = product.sku.trim() || product.slug;
      if (!product.sku || !product.slug || !product.name) {
        this.notifications.warning('Podaj nazwę produktu. Slug i SKU zostaną utworzone automatycznie.');
        return false;
      }
      return true;
    }

    const category = draft as AdminCategory;
    category.tags = this.parseList(this.listText(category.tags));
    if (this.data.mode !== 'add') return true;
    const label = category.translations['pl']?.label?.trim() || category.label.trim();
    category.label = category.label.trim() || label;
    category.slug = category.slug.trim() || this.slugify(label);

    if (!category.slug || !category.label) {
      this.notifications.warning('Podaj nazwę kategorii. Slug zostanie utworzony automatycznie.');
      return false;
    }

    return true;
  }

  private normalizeSections(page: AdminPage): void {
    const usedKeys = new Set<string>();

    page.sections.forEach((section, index) => {
      const baseKey = this.slugify(section.key || section.translations['pl']?.title || `section-${index + 1}`) || `section-${index + 1}`;
      let key = baseKey;
      let suffix = 2;
      while (usedKeys.has(key)) {
        key = `${baseKey}-${suffix}`;
        suffix += 1;
      }
      usedKeys.add(key);
      section.key = key;
      section.position = index;
    });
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

  private emptyTranslation(): AdminTranslation {
    return { eyebrow: '', title: '', body: '', label: '', description: '', name: '', longDescription: '', shortBody: '', longBody: '', linkLabel: '', linkUrl: '' };
  }

  private emptyPage(template: string): AdminPage {
    return { slug: '', template, isPublished: true, slideshowEnabled: false, slideshowIntervalSeconds: 10, slideshow: [], translations: { pl: this.emptyTranslation(), en: this.emptyTranslation() }, sections: [] };
  }

  private emptyCategory(parentSlug: string | null): AdminCategory {
    return { id: 0, slug: '', parentId: null, parentSlug, label: '', description: '', tags: [], status: 'ACTIVE', position: 0, isVisible: true, translations: { pl: this.emptyTranslation(), en: this.emptyTranslation() } };
  }

  private normalizeDraft(draft: AdminPage | AdminCategory | AdminProduct): AdminPage | AdminCategory | AdminProduct {
    draft.translations = this.normalizeTranslations(draft.translations);

    if ('sku' in draft) {
      draft.tags ??= [];
      draft.availability ??= 'AVAILABLE';
      draft.availableImmediately ??= false;
      draft.supportsFoundation ??= false;
      draft.media ??= [];
      draft.media = draft.media.map((media, position) => ({
        ...media,
        alt: media.alt ?? draft.name,
        usage: media.usage ?? 'BOTH',
        position: media.position ?? position,
      }));
      return draft;
    }

    if (!('sections' in draft)) {
      const category = draft as AdminCategory;
      category.tags ??= [];
      return category;
    }

    const page = draft as AdminPage;
    page.sections ??= [];
    page.sections = page.sections.map((section) => ({
      ...section,
      area: section.area ?? 'SECTION',
      translations: this.normalizeTranslations(section.translations),
      media: section.media ?? [],
    }));
    page.slideshow ??= [];
    page.slideshow = page.slideshow.map((slide) => ({
      ...slide,
      translations: {
        pl: slide.translations?.['pl'] ?? { body: '', buttonLabel: '', buttonUrl: '' },
        en: slide.translations?.['en'] ?? { body: '', buttonLabel: '', buttonUrl: '' },
      },
    }));
    return page;
  }

  private normalizeTranslations(translations: Record<string, AdminTranslation> | null | undefined): Record<string, AdminTranslation> {
    return {
      pl: { ...this.emptyTranslation(), ...(translations?.['pl'] ?? {}) },
      en: { ...this.emptyTranslation(), ...(translations?.['en'] ?? {}) },
    };
  }

  private emptyProduct(categorySlug: string): AdminProduct {
    return { sku: '', slug: '', categorySlug, name: '', description: '', priceCents: 0, stock: 0, isActive: true, availability: 'AVAILABLE', availableImmediately: false, supportsFoundation: false, tags: [], translations: { pl: this.emptyTranslation(), en: this.emptyTranslation() }, media: [] };
  }

  private parseList(value: string): string[] {
    return [...new Set(value.split(/[,\n]/).map((entry) => entry.trim()).filter(Boolean))];
  }

  private label(draft: AdminPage | AdminCategory | AdminProduct): string {
    if ('sku' in draft) return draft.translations['pl']?.name || draft.name || draft.sku;
    if ('parentId' in draft) return draft.translations['pl']?.label || draft.label || draft.slug;
    return draft.translations['pl']?.title || draft.slug;
  }

  private kindLabel(kind: CmsEntityKind): string {
    return kind === 'page' ? 'stronę / artykuł' : kind === 'category' ? 'kategorię' : 'produkt';
  }
}
