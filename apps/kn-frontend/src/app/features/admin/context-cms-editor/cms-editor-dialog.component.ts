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
import { finalize, of } from 'rxjs';

import { ConfirmationService } from '../../../core/confirmation.service';
import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { NotificationService } from '../../../core/notification.service';
import { RichTextEditorComponent } from '../../../shared/rich-text-editor/rich-text-editor.component';
import { ImageLibraryService } from '../../../shared/image-library-dialog/image-library.service';
import { PreloaderComponent } from '../../../shared/preloader/preloader.component';
import { AdminAdoptionListing, AdminAdoptionRabbit, AdminApiService, AdminMenuItem, AdminOrganization, AdminPage, AdminSnapshot, AdminTranslation } from '../admin/admin-api.service';
import { CmsAsideEditorComponent } from './cms-aside-editor/cms-aside-editor.component';
import { CmsSlideshowEditorComponent } from './cms-slideshow-editor/cms-slideshow-editor.component';
import { CmsEditorDialogData, CmsEntityKind, cleanCmsPath, defaultKindForPath, resolveCmsEntity } from './cms-context.models';
import { buildCmsHierarchy } from './cms-hierarchy';
import { ImageFocusPickerComponent } from './image-focus-picker/image-focus-picker.component';

const LANGUAGES = ['pl', 'en'] as const;

@Component({
  selector: 'app-cms-editor-dialog',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTabsModule, PreloaderComponent, RichTextEditorComponent, CmsAsideEditorComponent, CmsSlideshowEditorComponent, ImageFocusPickerComponent],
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
  protected readonly draft = signal<AdminPage | AdminAdoptionListing | AdminOrganization | null>(null);
  protected readonly parentPath = signal<string>('root');
  protected readonly newTagLabel = signal('');
  protected readonly slideshowEditorOpen = signal(false);
  /** Whether the page was published when the editor opened (drives the draft/publish buttons). */
  protected readonly wasPublished = signal(false);
  protected readonly isPageDraft = computed(() => this.kind() === 'page' && !!this.draft());
  protected readonly menuOptions = computed(() => {
    const items = this.snapshot()?.menuItems ?? [];
    const currentPath = this.kind() === 'page' && this.data.mode === 'edit' ? cleanCmsPath(this.data.path) : null;
    const shopIds = this.shopMenuItemIds(items);
    return items.filter((item) => item.area === 'MAIN' && item.path !== currentPath && !shopIds.has(item.id));
  });
  protected readonly menuHierarchyOptions = computed(() => buildCmsHierarchy(this.menuOptions()));
  protected readonly linkHierarchyOptions = computed(() => {
    const snapshot = this.snapshot();
    return snapshot ? buildCmsHierarchy(this.linkMenuItems(snapshot)) : [];
  });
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

  /**
   * Pages: `draft` saves as unpublished (only admins see it), `publish` saves and publishes.
   * Other content has no publishing state and just saves.
   */
  protected save(mode?: 'draft' | 'publish'): void {
    const draft = this.draft();
    if (!draft || this.saving()) return;
    const previousPublished = (draft as AdminPage).isPublished;
    if (mode && this.kind() === 'page') {
      (draft as AdminPage).isPublished = mode === 'publish';
    }
    if (!this.prepareDraft(draft)) return;

    const confirmation = this.saveConfirmation(draft, mode);
    const confirmed$ = confirmation ? this.confirmation.confirm(confirmation) : of(true);
    confirmed$.subscribe((confirmed) => {
      if (!confirmed) {
        if (mode && this.kind() === 'page') (draft as AdminPage).isPublished = previousPublished;
        return;
      }

      const request = this.requestFor(draft);
      this.saving.set(true);
      request.pipe(finalize(() => this.saving.set(false))).subscribe({
        next: () => {
          this.refresh.notifyContentChanged();
          this.notifications.success(
            mode === 'draft' ? 'Zapisano szkic.'
              : mode === 'publish' && !this.wasPublished() ? 'Opublikowano.'
              : this.data.mode === 'add' ? 'Dodano zawartość.' : 'Zapisano zmiany.',
          );
          this.dialogRef.close(true);
        },
        error: (error) => this.notifications.error(error?.error?.message || 'Nie udało się zapisać zawartości.'),
      });
    });
  }

  /** Saving a draft needs no confirmation; publishing, unpublishing and other saves do. */
  private saveConfirmation(draft: AdminPage | AdminAdoptionListing | AdminOrganization, mode?: 'draft' | 'publish'): { title: string; message: string } | null {
    const name = `„${this.label(draft)}”`;
    if (mode === 'draft') {
      return this.wasPublished()
        ? { title: 'Cofnąć do szkicu?', message: `${name} zniknie ze strony i będzie widoczna tylko dla administratorów.` }
        : null;
    }
    if (mode === 'publish') {
      return this.wasPublished()
        ? { title: 'Zapisać zmiany?', message: `Zmiany w ${name} od razu będą widoczne na stronie.` }
        : { title: 'Opublikować?', message: `${name} będzie widoczna dla wszystkich.` };
    }
    const action = this.data.mode === 'add' ? 'dodać' : 'zapisać';
    return { title: this.data.mode === 'add' ? 'Dodać zawartość?' : 'Zapisać zmiany?', message: `Czy chcesz ${action} ${name}?` };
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
    this.imageLibrary.open('Zdjęcie główne').subscribe((asset) => {
      if (!asset) return;
      page.mainImageSrc = asset.src;
      page.mainImageFocusX = 50;
      page.mainImageFocusY = 50;
      page.mainImageAlt = asset.alt ?? asset.name;
    });
  }

  protected removeMainImage(page: AdminPage): void {
    page.mainImageSrc = null;
    page.mainImageAlt = null;
  }

  protected toggleSlideshowEditor(): void {
    this.slideshowEditorOpen.update((open) => !open);
  }

  protected hasSlideshow(page: AdminPage): boolean {
    return Boolean(page.slideshow?.length);
  }

  protected chooseShortImage(page: AdminPage): void {
    this.imageLibrary.open('Zdjęcie na kafelku').subscribe((asset) => {
      if (!asset) return;
      page.shortImageSrc = asset.src;
      page.shortImageFocusX = 50;
      page.shortImageFocusY = 50;
      page.shortImageAlt = asset.alt ?? asset.name;
    });
  }

  protected removeShortImage(page: AdminPage): void {
    page.shortImageSrc = null;
    page.shortImageAlt = null;
  }

  protected addTag(page: AdminPage): void {
    const label = this.newTagLabel().trim();
    if (!label) {
      this.notifications.warning('Podaj nazwę nowego tagu.');
      return;
    }

    const slug = this.slugify(label);
    if (!slug) {
      this.notifications.warning('Nie udało się utworzyć sluga dla tagu.');
      return;
    }

    const snapshot = this.snapshot();
    const existingTag = snapshot?.tags.find((tag) => tag.slug === slug);
    const tag = existingTag ?? {
      id: -Date.now(),
      slug,
      label,
      group: null,
      position: snapshot?.tags.length ?? 0,
    };

    if (!existingTag && snapshot) {
      this.snapshot.set({
        ...snapshot,
        tags: [...snapshot.tags, tag].sort((first, second) => first.label.localeCompare(second.label)),
      });
    }

    page.tagSlugs = [...new Set([...(page.tagSlugs ?? []), slug])];
    page.tags = [...new Map([...(page.tags ?? []), tag].map((entry) => [entry.slug, entry])).values()];
    this.newTagLabel.set('');
  }

  protected removeSection(page: AdminPage, index: number): void {
    page.sections.splice(index, 1);
  }

  protected addRabbit(listing: AdminAdoptionListing): void {
    listing.rabbits.push(this.emptyRabbit(listing.rabbits.length + 1));
  }

  protected removeRabbit(listing: AdminAdoptionListing, index: number): void {
    listing.rabbits.splice(index, 1);
  }

  protected chooseRabbitImage(rabbit: AdminAdoptionRabbit): void {
    this.imageLibrary.open('Wybierz zdjęcie królika').subscribe((asset) => {
      if (!asset) return;
      rabbit.images.push({ assetId: asset.id, src: asset.src, alt: asset.alt ?? asset.name, name: asset.name, kind: 'IMAGE', position: rabbit.images.length });
    });
  }

  protected removeRabbitImage(rabbit: AdminAdoptionRabbit, index: number): void {
    rabbit.images.splice(index, 1);
  }

  private initializeDraft(snapshot: AdminSnapshot): void {
    if (this.data.mode === 'edit') {
      const resolved = resolveCmsEntity(snapshot, this.data.path);
      const cleanPath = cleanCmsPath(this.data.path);
      const currentItem = snapshot.menuItems.find((item) => cleanCmsPath(item.path) === cleanPath);
      this.kind.set(resolved.kind);
      this.draft.set(resolved.value
        ? structuredClone(resolved.value)
        : resolved.kind === 'page'
          ? this.pageFromPath(cleanPath, currentItem)
          : null);
      if (resolved.kind === 'page') {
        const parentItem = currentItem?.parentId
          ? snapshot.menuItems.find((item) => item.id === currentItem.parentId)
          : null;
        this.parentPath.set(parentItem?.path ?? this.parentPathFromRoute(cleanPath));
      }
      this.wasPublished.set(resolved.kind === 'page' && !!resolved.value && !!(resolved.value as AdminPage).isPublished);
      return;
    }

    this.wasPublished.set(false);

    const cleanPath = cleanCmsPath(this.data.path);
    if (this.kind() === 'adoption') {
      this.draft.set(this.emptyAdoption());
    } else if (this.kind() === 'organization') {
      this.draft.set(this.emptyOrganization());
    } else {
      this.parentPath.set(cleanPath === '/blog' || cleanPath.startsWith('/blog/') ? '/blog' : cleanPath);
      this.draft.set(this.emptyPage(cleanPath === '/blog' || cleanPath.startsWith('/blog/') ? 'article' : 'page'));
    }
  }

  private requestFor(draft: AdminPage | AdminAdoptionListing | AdminOrganization) {
    if (this.kind() === 'organization') {
      return this.data.mode === 'add' ? this.adminApi.createOrganization(draft as AdminOrganization) : this.adminApi.saveOrganization(draft as AdminOrganization);
    }

    if (this.kind() === 'adoption') {
      return this.data.mode === 'add' ? this.adminApi.createAdoptionListing(draft as AdminAdoptionListing) : this.adminApi.saveAdoptionListing(draft as AdminAdoptionListing);
    }

    const page = draft as AdminPage;
    return this.data.mode === 'add'
      ? this.adminApi.createPage({ ...page, parentPath: this.parentPath() } as AdminPage & { parentPath: string })
      : this.adminApi.savePage({ ...page, parentPath: this.parentPath() });
  }

  private prepareDraft(draft: AdminPage | AdminAdoptionListing | AdminOrganization): boolean {
    if (this.kind() === 'organization') {
      const organization = draft as AdminOrganization;
      organization.name = organization.name.trim();
      organization.slug = organization.slug.trim() || this.slugify(organization.name);
      organization.type = organization.type || 'association';
      organization.country = organization.country || 'Polska';
      if (!organization.slug || !organization.name) {
        this.notifications.warning('Podaj nazwę organizacji. Slug zostanie utworzony automatycznie.');
        return false;
      }
      return true;
    }

    if (this.kind() === 'adoption') {
      const listing = draft as AdminAdoptionListing;
      listing.title = listing.title.trim();
      listing.slug = listing.slug.trim() || this.slugify(listing.title);
      listing.rabbits = listing.rabbits.filter((rabbit) => rabbit.name.trim()).map((rabbit, index) => ({
        ...rabbit,
        name: rabbit.name.trim(),
        sex: rabbit.sex || 'unknown',
        homeType: rabbit.homeType === 'temporary' ? 'temporary' : 'permanent',
        seekingSince: rabbit.seekingSince || this.todayInputValue(),
        diseaseSlugs: rabbit.diseaseSlugs ?? rabbit.diseases?.map((disease) => disease.slug) ?? [],
        images: (rabbit.images ?? []).map((image, imageIndex) => ({ ...image, position: imageIndex })),
      }));
      if (!listing.slug || !listing.title || !listing.rabbits.length) {
        this.notifications.warning('Podaj tytuł ogłoszenia i dodaj przynajmniej jednego królika.');
        return false;
      }
      return true;
    }

    if (this.kind() === 'page') {
      const page = draft as AdminPage;
      page.slideshow = (page.slideshow ?? []).filter((slide) => slide.src).map((slide, position) => ({
        ...slide,
        position,
        textPosition: slide.textPosition ?? 'BOTTOM_LEFT',
        buttonPosition: slide.buttonPosition ?? 'BELOW',
        translations: {
          pl: { ...this.emptySlideshowTranslation(), ...(slide.translations?.['pl'] ?? {}) },
          en: { ...this.emptySlideshowTranslation(), ...(slide.translations?.['en'] ?? {}) },
        },
      }));
      page.slideshowIntervalSeconds = Math.max(0, Math.round(Number(page.slideshowIntervalSeconds ?? 10) || 0));
      page.slideshowEnabled = page.template === 'home' && Boolean(page.slideshowEnabled && page.slideshow.length);
      this.normalizeSections(page);
      if (this.data.mode !== 'add') return true;
      const title = page.translations['pl']?.title?.trim() ?? '';
      page.slug = page.slug.trim() || this.slugify(title);
      if (!page.slug || !title) {
        this.notifications.warning('Podaj polski tytu\u0142 strony. Slug zostanie utworzony automatycznie.');
        return false;
      }
      return true;
    }

    return false;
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

  private emptySlideshowTranslation() {
    return { body: '', buttonLabel: '', buttonUrl: '' };
  }

  private emptyPage(template: string): AdminPage {
    return {
      slug: '',
      template: template === 'page' ? 'site' : template,
      publishedAt: new Date().toISOString().slice(0, 10),
      author: '',
      isPublished: false, // new pages start as drafts until "Opublikuj"
      slideshowEnabled: false,
      slideshowIntervalSeconds: 10,
      slideshow: [],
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

  private pageFromPath(path: string, item?: { path: string; label: string; translations: Record<string, AdminTranslation> }): AdminPage {
    const page = this.emptyPage('site');
    const cleanPath = cleanCmsPath(item?.path ?? path);
    const labels = this.fallbackPageLabels(cleanPath);
    const fallbackTitle = item?.translations['pl']?.label || item?.label || labels.title;
    page.slug = cleanPath === '/' ? 'home' : cleanPath.split('/').filter(Boolean).at(-1) ?? '';
    page.translations = {
      pl: { ...this.emptyTranslation(), eyebrow: labels.eyebrow, title: fallbackTitle, body: '' },
      en: { ...this.emptyTranslation(), eyebrow: labels.enEyebrow, title: item?.translations['en']?.label || labels.enTitle || fallbackTitle, body: '' },
    };
    return page;
  }

  private fallbackPageLabels(path: string): { eyebrow: string; title: string; enEyebrow: string; enTitle: string } {
    const labels: Record<string, { eyebrow: string; title: string; enEyebrow: string; enTitle: string }> = {
      '/fundacja/cel': { eyebrow: 'Fundacja', title: 'Cel', enEyebrow: 'Foundation', enTitle: 'Goal' },
      '/fundacja/dane': { eyebrow: 'Fundacja', title: 'Dane', enEyebrow: 'Foundation', enTitle: 'Details' },
      '/fundacja/statut': { eyebrow: 'Fundacja', title: 'Statut', enEyebrow: 'Foundation', enTitle: 'Statute' },
      '/fundacja': { eyebrow: 'Fundacja', title: 'Fundacja', enEyebrow: 'Foundation', enTitle: 'Foundation' },
      '/kontakt': { eyebrow: 'Kontakt', title: 'Skontaktuj si\u0119 z nami', enEyebrow: 'Contact', enTitle: 'Contact us' },
      '/blog': { eyebrow: 'Blog', title: 'Blog', enEyebrow: 'Blog', enTitle: 'Blog' },
    };
    const fallbackTitle = path === '/' ? 'Kr\u00f3licza Nora' : this.humanizeSlug(path.split('/').filter(Boolean).at(-1) ?? '');
    return labels[path] ?? { eyebrow: '', title: fallbackTitle, enEyebrow: '', enTitle: fallbackTitle };
  }

  private humanizeSlug(slug: string): string {
    return slug
      .split('-')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  private todayInputValue(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private parentPathFromRoute(path: string): string {
    const parts = path.split('/').filter(Boolean);
    if (parts.length <= 1) return 'root';
    return `/${parts.slice(0, -1).join('/')}`;
  }

  private emptyAdoption(): AdminAdoptionListing {
    return {
      slug: '',
      title: '',
      organization: 'Fundacja Króliczej Nory',
      location: 'Poznań',
      regionSlug: 'wielkopolskie',
      contactEmail: 'fundacja@krolicza-nora.com.pl',
      contactPhone: '+48 787 569 833',
      isPublished: true,
      position: 0,
      rabbits: [this.emptyRabbit(1)],
    };
  }

  private emptyRabbit(index: number): AdminAdoptionRabbit {
    return {
      name: `Królik ${index}`,
      birthDate: null,
      sex: 'unknown',
      homeType: 'permanent',
      seekingSince: this.todayInputValue(),
      isVaccinated: false,
      isCastrated: false,
      diseaseSlugs: [],
      description: '',
      images: [],
    };
  }

  private label(draft: AdminPage | AdminAdoptionListing | AdminOrganization): string {
    if ('rabbits' in draft) return draft.title || draft.slug;
    if ('name' in draft) return draft.name || draft.slug;
    return draft.translations['pl']?.title || draft.slug;
  }

  private emptyOrganization(): AdminOrganization {
    return {
      slug: '',
      name: '',
      shortName: null,
      type: 'foundation',
      acceptsRabbits: true,
      phone: null,
      email: null,
      website: null,
      street: null,
      buildingNo: null,
      apartmentNo: null,
      postalCode: null,
      city: '',
      region: 'wielkopolskie',
      country: 'Polska',
      latitude: null,
      longitude: null,
      isVisible: true,
      position: this.snapshot()?.organizations?.length ?? 0,
    };
  }

  private linkMenuItems(snapshot: AdminSnapshot): AdminMenuItem[] {
    const shopIds = this.shopMenuItemIds(snapshot.menuItems);
    const items = snapshot.menuItems
      .filter((item) => item.area === 'MAIN' && !shopIds.has(item.id))
      .map((item) => ({ ...item }));
    const paths = new Set(items.map((item) => cleanCmsPath(item.path)));
    const blogParent = items.find((item) => cleanCmsPath(item.path) === '/blog');
    const adoptionsParent = items.find((item) => cleanCmsPath(item.path) === '/adopcje/kroliczki')
      ?? items.find((item) => cleanCmsPath(item.path) === '/adopcje');
    let syntheticId = -1;

    const addSynthetic = (path: string, label: string, parentId: number | null, position: number, icon = 'link') => {
      const cleanPath = cleanCmsPath(path);
      if (paths.has(cleanPath)) return;
      paths.add(cleanPath);
      items.push({
        id: syntheticId--,
        parentId,
        area: 'MAIN',
        label,
        path: cleanPath,
        icon,
        position,
        translations: {
          pl: { label },
          en: { label },
        },
      });
    };

    snapshot.pages
      .filter((page) => page.template === 'article')
      .forEach((page, index) => {
        const label = page.translations['pl']?.title || page.slug;
        addSynthetic(`/blog/${page.slug}`, label, blogParent?.id ?? null, 1000 + index, 'article');
      });

    snapshot.adoptionListings
      .filter((listing) => listing.isPublished !== false)
      .forEach((listing, index) => {
        const label = listing.title || listing.names?.join(', ') || listing.slug;
        addSynthetic(`/adopcje/kroliczki/${listing.slug}`, label, adoptionsParent?.id ?? null, 1000 + index, 'pets');
      });

    addSynthetic('/konto', 'Konto', null, 9000, 'account_circle');

    return items;
  }

  private isShopMenuItem(item: AdminMenuItem): boolean {
    const label = `${item.label} ${item.translations['pl']?.label ?? ''}`.toLowerCase();
    const path = cleanCmsPath(item.path);
    return path.startsWith('/sklep')
      || label.includes('sklep w króliczej norze')
      || label.includes('sklep w krĂłliczej norze')
      || label.includes('siano')
      || label.includes('gałązki')
      || label.includes('gaĹ‚Ä…zki');
  }

  private shopMenuItemIds(items: AdminMenuItem[]): Set<number> {
    const ids = new Set<number>();
    let changed = true;
    while (changed) {
      changed = false;
      for (const item of items) {
        if (ids.has(item.id)) continue;
        if (this.isShopMenuItem(item) || (item.parentId != null && ids.has(item.parentId))) {
          ids.add(item.id);
          changed = true;
        }
      }
    }
    return ids;
  }

  private kindLabel(kind: CmsEntityKind): string {
    return kind === 'adoption' ? 'ogłoszenie adopcyjne' : kind === 'organization' ? 'organizację' : 'stronę / artykuł';
  }
}
