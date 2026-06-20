import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { finalize } from 'rxjs';

import { ConfirmationService } from '../../../core/confirmation.service';
import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { NotificationService } from '../../../core/notification.service';
import { RichTextEditorComponent } from '../../../shared/rich-text-editor/rich-text-editor.component';
import { ImageLibraryService } from '../../../shared/image-library-dialog/image-library.service';
import { AdminApiService, AdminCategory, AdminPage, AdminProduct, AdminSnapshot, AdminTranslation } from '../admin/admin-api.service';
import { CmsAsideEditorComponent } from './cms-aside-editor/cms-aside-editor.component';
import { CmsEditorDialogData, CmsEntityKind, cleanCmsPath, defaultKindForPath, resolveCmsEntity } from './cms-context.models';
import { buildCmsHierarchy } from './cms-hierarchy';

const LANGUAGES = ['pl', 'en'] as const;

@Component({
  selector: 'app-cms-editor-dialog',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTabsModule, RichTextEditorComponent, CmsAsideEditorComponent],
  templateUrl: './cms-editor-dialog.component.html',
  styleUrl: './cms-editor-dialog.component.css',
})
export class CmsEditorDialogComponent {
  private readonly adminApi = inject(AdminApiService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly dialogRef = inject(MatDialogRef<CmsEditorDialogComponent>);
  private readonly notifications = inject(NotificationService);
  private readonly refresh = inject(CmsRefreshService);
  private readonly imageLibrary = inject(ImageLibraryService);
  protected readonly data = inject<CmsEditorDialogData>(MAT_DIALOG_DATA);

  protected readonly languages = LANGUAGES;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly snapshot = signal<AdminSnapshot | null>(null);
  protected readonly kind = signal<CmsEntityKind>(this.data.kind ?? defaultKindForPath(this.data.path));
  protected readonly draft = signal<AdminPage | AdminCategory | AdminProduct | null>(null);
  protected readonly parentPath = signal<string>('root');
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
      imageAlign: 'TOP_LEFT',
      imageSizeMode: 'WIDTH',
      imageMaxSize: null,
      buttonsAlign: 'LEFT',
      translations: { pl: this.emptyTranslation(), en: this.emptyTranslation() },
      media: [],
    });
  }

  protected addMainButton(page: AdminPage, language: string): void {
    const translation = page.translations[language];
    translation.buttons = [...(translation.buttons ?? []), { label: '', url: '' }];
  }

  protected removeMainButton(page: AdminPage, language: string, index: number): void {
    const translation = page.translations[language];
    translation.buttons = (translation.buttons ?? []).filter((_, buttonIndex) => buttonIndex !== index);
  }

  protected chooseMainImage(page: AdminPage): void {
    this.imageLibrary.open('Wybierz obraz głównej zawartości').subscribe((asset) => {
      if (!asset) return;
      page.mainImageSrc = asset.src;
      page.mainImageAlt = asset.alt ?? asset.name;
    });
  }

  protected removeMainImage(page: AdminPage): void {
    page.mainImageSrc = null;
    page.mainImageAlt = null;
  }

  protected chooseShortImage(page: AdminPage): void {
    this.imageLibrary.open('Wybierz obraz wersji short').subscribe((asset) => {
      if (!asset) return;
      page.shortImageSrc = asset.src;
      page.shortImageAlt = asset.alt ?? asset.name;
    });
  }

  protected removeShortImage(page: AdminPage): void {
    page.shortImageSrc = null;
    page.shortImageAlt = null;
  }

  protected removeSection(page: AdminPage, index: number): void {
    page.sections.splice(index, 1);
  }

  protected addProductMedia(product: AdminProduct): void {
    product.media.push({ src: '', alt: '', kind: 'IMAGE', usage: 'BOTH', position: product.media.length });
  }

  protected removeProductMedia(product: AdminProduct, index: number): void {
    product.media.splice(index, 1);
  }

  private initializeDraft(snapshot: AdminSnapshot): void {
    if (this.data.mode === 'edit') {
      const resolved = resolveCmsEntity(snapshot, this.data.path);
      this.kind.set(resolved.kind);
      this.draft.set(resolved.value ? structuredClone(resolved.value) : null);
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
      const parentSlug = cleanPath.startsWith('/sklep/kategoria/') ? cleanPath.split('/').at(-1) ?? null : null;
      this.draft.set(this.emptyCategory(parentSlug));
    } else if (this.kind() === 'product') {
      const categorySlug = cleanPath.startsWith('/sklep/kategoria/') ? cleanPath.split('/').at(-1) ?? '' : '';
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

    if (this.data.mode !== 'add') {
      return true;
    }

    if (this.kind() === 'product') {
      const product = draft as AdminProduct;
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
    let hasRightBlock = false;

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
      section.area = String(section.area ?? 'SECTION').toUpperCase() === 'RIGHT' ? 'RIGHT' : 'SECTION';
      section.imageAlign = section.imageAlign === 'TOP' ? 'TOP_LEFT' : section.imageAlign ?? 'TOP_LEFT';
      section.imageSizeMode = section.imageSizeMode ?? 'WIDTH';
      section.buttonsAlign = section.buttonsAlign ?? 'LEFT';
      if (section.area === 'RIGHT') {
        section.area = hasRightBlock ? 'SECTION' : 'RIGHT';
        hasRightBlock = true;
      }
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
    return { eyebrow: '', title: '', body: '', label: '', description: '', name: '', longDescription: '', shortBody: '', longBody: '', linkLabel: '', linkUrl: '', buttons: [] };
  }

  private emptyPage(template: string): AdminPage {
    return {
      slug: '',
      template: template === 'page' ? 'site' : template,
      isPublished: true,
      mainImageAlign: 'TOP_LEFT',
      mainImageSizeMode: 'WIDTH',
      mainImageMaxSize: null,
      mainImageDescription: null,
      mainButtonsAlign: 'LEFT',
      tagSlugs: [],
      shortImagePosition: 'TOP',
      shortImageDescription: null,
      shortImageSizeMode: 'WIDTH',
      shortImageMaxSize: null,
      translations: { pl: this.emptyTranslation(), en: this.emptyTranslation() },
      sections: [],
    };
  }

  private emptyCategory(parentSlug: string | null): AdminCategory {
    return { id: 0, slug: '', parentId: null, parentSlug, label: '', description: '', status: 'ACTIVE', position: 0, isVisible: true, translations: { pl: this.emptyTranslation(), en: this.emptyTranslation() } };
  }

  private emptyProduct(categorySlug: string): AdminProduct {
    return { sku: '', slug: '', categorySlug, name: '', description: '', priceCents: 0, stock: 0, isActive: true, translations: { pl: this.emptyTranslation(), en: this.emptyTranslation() }, media: [] };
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
