import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, tap } from 'rxjs';

import { AdoptionHomeType, AdoptionListing, AdoptionRabbit, AdoptionRegion, AdoptionSection, CmsImage, CmsPageContent, imageFocus } from '../../../core/cms-content';
import { RowsOverflowDirective } from '../../../shared/rows-overflow/rows-overflow.directive';
import { AdoptionFavoritesStore } from '../../../core/adoption-favorites.store';
import { ContentApiService } from '../../../core/content-api.service';
import { PreloaderComponent } from '../../../shared/preloader/preloader.component';
import { genderForm, monthYearGenitive } from '../registry-dates';

type SexFilter = 'all' | 'female' | 'male' | 'unknown';
type AgeFilter = 'all' | 'young' | 'adult' | 'senior' | 'unknown';
type HealthFilter = 'all' | 'healthy' | 'treatment';
type HomeFilter = 'all' | AdoptionHomeType;
type SortMode = 'newest' | 'oldest' | 'age-asc' | 'age-desc';

/** Registry tabs: the key is the `zakladka` query param and the section key of the CMS page "rejestr-krolikow". */
interface RegistryTab {
  key: string;
  section: AdoptionSection;
  label: string;
  intro: string;
}

/** Labels here are only used until the CMS page answers (or when it is missing). */
const REGISTRY_TABS: ReadonlyArray<{ key: string; section: AdoptionSection; label: string }> = [
  { key: 'do-adopcji', section: 'adoption', label: 'Do adopcji' },
  { key: 'mieszkancy', section: 'resident', label: 'Stali mieszkańcy Nory' },
  { key: 'spoza-nory', section: 'outside', label: 'Spoza Nory' },
  { key: 'znalazly-dom', section: 'adopted', label: 'Znalazły dom' },
];

/** A news badge shows on "Znalazły dom" tiles for this long after the latest update. */
const FRESH_UPDATE_DAYS = 60;

@Component({
  selector: 'app-adoption-list-page',
  imports: [FormsModule, MatCheckboxModule, MatFormFieldModule, MatIconModule, MatSelectModule, PreloaderComponent, RouterLink, RowsOverflowDirective],
  templateUrl: './adoption-list.page.html',
  styleUrl: './adoption-list.page.css',
})
export class AdoptionListPage {
  protected readonly imageFocus = imageFocus;
  private readonly contentApi = inject(ContentApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly slideTransitionTimers = new Map<string, number>();
  protected readonly favorites = inject(AdoptionFavoritesStore);
  protected readonly adoptionsLoaded = signal(false);
  protected readonly content = toSignal(this.contentApi.getAdoptions().pipe(tap(() => this.adoptionsLoaded.set(true))), {
    initialValue: { eyebrow: '', title: '', body: '', regions: [], listings: [] },
  });
  protected readonly pageSizeOptions = [6, 12, 20];
  protected readonly pageSize = signal(6);
  protected readonly pageIndex = signal(0);
  protected readonly activeSlides = signal<Record<string, number>>({});
  protected readonly previousSlides = signal<Record<string, number>>({});
  protected readonly slideDirections = signal<Record<string, 1 | -1>>({});
  protected readonly loadedImages = signal<ReadonlySet<string>>(new Set());
  protected readonly previewImage = signal<CmsImage | null>(null);
  protected readonly sexFilter = signal<SexFilter>('all');
  protected readonly ageFilter = signal<AgeFilter>('all');
  protected readonly healthFilter = signal<HealthFilter>('all');
  protected readonly homeFilter = signal<HomeFilter>('all');
  protected readonly regionFilter = signal('all');
  protected readonly sortMode = signal<SortMode>('newest');
  private readonly registryPage = toSignal<CmsPageContent | null>(this.contentApi.getPage('rejestr-krolikow'), { initialValue: null });
  private readonly tabKey = toSignal(this.route.queryParamMap.pipe(
    map((params) => params.get('zakladka') ?? ''),
    tap(() => this.pageIndex.set(0)),
  ), { initialValue: '' });
  protected readonly tabs = computed<RegistryTab[]>(() => {
    const sections = this.registryPage()?.sections ?? [];
    return REGISTRY_TABS.map((tab) => {
      const cms = sections.find((section) => section.key === tab.key);
      return { ...tab, label: cms?.title || tab.label, intro: cms?.body ?? '' };
    });
  });
  protected readonly activeTab = computed(() => this.tabs().find((tab) => tab.key === this.tabKey()) ?? this.tabs()[0]);
  protected readonly heading = computed(() => {
    const page = this.registryPage();
    return page?.title && page.title !== page.slug
      ? { eyebrow: page.eyebrow, title: page.title, body: page.body }
      : { eyebrow: this.content().eyebrow, title: this.content().title, body: '' };
  });
  /** Filters about finding a home only make sense in the adoption tabs. */
  protected readonly showFilters = computed(() => ['adoption', 'outside'].includes(this.activeTab().section));
  protected readonly allListings = computed(() => this.content().listings);
  protected readonly listings = computed(() => {
    const section = this.activeTab().section;
    return this.allListings().filter((listing) => (listing.section ?? 'adoption') === section);
  });
  protected readonly regionOptions = computed(() => {
    if (this.content().regions?.length) {
      return [...(this.content().regions ?? [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.label.localeCompare(b.label));
    }
    const regions = new Map<string, string>();
    for (const listing of this.listings()) {
      const slug = listing.regionSlug || this.slugify(listing.location || '');
      if (slug) {
        regions.set(slug, this.regionLabel(listing));
      }
    }
    return [...regions.entries()]
      .map(([slug, label]) => ({ slug, label } satisfies AdoptionRegion))
      .sort((a, b) => a.label.localeCompare(b.label));
  });
  /** Regions that have at least one listing: shown as quick filter chips. */
  protected readonly usedRegions = computed(() => {
    const used = new Set(this.listings().map((listing) => listing.regionSlug || this.slugify(listing.location || '')));
    return this.regionOptions().filter((region) => used.has(region.slug));
  });
  protected readonly moreFiltersOpen = signal(false);
  /** Phones: quick filters show two rows until expanded. */
  protected readonly chipsExpanded = signal(false);
  protected readonly hasFilters = computed(() => (
    this.sexFilter() !== 'all'
    || this.ageFilter() !== 'all'
    || this.healthFilter() !== 'all'
    || this.homeFilter() !== 'all'
    || this.regionFilter() !== 'all'
  ));
  protected readonly filteredListings = computed(() => {
    const sex = this.sexFilter();
    const age = this.ageFilter();
    const health = this.healthFilter();
    const region = this.regionFilter();
    const home = this.homeFilter();
    const filtered = this.listings().filter((listing) => {
      const rabbits = listing.rabbits;
      const matchesSex = sex === 'all' || rabbits.some((rabbit) => rabbit.sex === sex);
      const matchesAge = age === 'all' || rabbits.some((rabbit) => this.ageBucket(rabbit) === age);
      const matchesHealth = health === 'all'
        || (health === 'healthy' ? rabbits.every((rabbit) => !rabbit.hasDiseases) : rabbits.some((rabbit) => rabbit.hasDiseases));
      const matchesHome = home === 'all' || rabbits.some((rabbit) => this.homeTypes(rabbit).includes(home));
      const listingRegion = listing.regionSlug || this.slugify(listing.location || '');
      const matchesRegion = region === 'all' || listingRegion === region;
      return matchesSex && matchesAge && matchesHealth && matchesHome && matchesRegion;
    });

    return filtered.sort((a, b) => this.compareListings(a, b));
  });
  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredListings().length / this.pageSize())));
  protected readonly hasMultiplePages = computed(() => this.totalPages() > 1);
  protected readonly pageSizeDisabled = computed(() => this.filteredListings().length <= this.pageSizeOptions[0]);
  protected readonly pagedListings = computed(() => {
    const page = Math.min(this.pageIndex(), this.totalPages() - 1);
    const start = page * this.pageSize();
    return this.filteredListings().slice(start, start + this.pageSize());
  });

  protected setPageSize(size: number): void {
    this.pageSize.set(Number(size));
    this.pageIndex.set(0);
  }

  protected setSexFilter(value: SexFilter): void {
    this.sexFilter.set(value);
    this.pageIndex.set(0);
  }

  protected setAgeFilter(value: AgeFilter): void {
    this.ageFilter.set(value);
    this.pageIndex.set(0);
  }

  protected setHealthFilter(value: HealthFilter): void {
    this.healthFilter.set(value);
    this.pageIndex.set(0);
  }

  protected setHomeFilter(value: HomeFilter): void {
    this.homeFilter.set(value);
    this.pageIndex.set(0);
  }

  protected setRegionFilter(value: string): void {
    this.regionFilter.set(value);
    this.pageIndex.set(0);
  }

  protected clearFilters(): void {
    this.sexFilter.set('all');
    this.ageFilter.set('all');
    this.healthFilter.set('all');
    this.homeFilter.set('all');
    this.regionFilter.set('all');
    this.pageIndex.set(0);
  }

  /** Quick filter chips toggle one value of a filter on and off. */
  protected toggleSex(value: SexFilter): void {
    this.setSexFilter(this.sexFilter() === value ? 'all' : value);
  }

  protected toggleAge(value: AgeFilter): void {
    this.setAgeFilter(this.ageFilter() === value ? 'all' : value);
  }

  protected toggleHome(value: HomeFilter): void {
    this.setHomeFilter(this.homeFilter() === value ? 'all' : value);
  }

  protected toggleRegion(value: string): void {
    this.setRegionFilter(this.regionFilter() === value ? 'all' : value);
  }

  protected setSortMode(value: SortMode): void {
    this.sortMode.set(value);
    this.pageIndex.set(0);
  }

  protected nextPage(): void {
    this.pageIndex.update((page) => Math.min(this.totalPages() - 1, page + 1));
  }

  protected previousPage(): void {
    this.pageIndex.update((page) => Math.max(0, page - 1));
  }

  protected slideImages(listing: AdoptionListing): CmsImage[] {
    return listing.rabbits.flatMap((rabbit) => rabbit.images.map((image) => ({ ...image, alt: image.alt || rabbit.name })));
  }

  protected activeSlide(slug: string): number {
    return this.activeSlides()[slug] ?? 0;
  }

  protected previousSlide(slug: string): number | null {
    return this.previousSlides()[slug] ?? null;
  }

  protected slideDirection(slug: string): 1 | -1 {
    return this.slideDirections()[slug] ?? 1;
  }

  protected setActiveSlide(slug: string, index: number): void {
    const current = this.activeSlide(slug);
    if (index === current) return;
    this.transitionSlide(slug, index, index < current ? -1 : 1);
  }

  protected moveSlide(slug: string, count: number, step: number): void {
    if (count < 2) return;
    const current = this.activeSlide(slug);
    this.transitionSlide(slug, (current + step + count) % count, step < 0 ? -1 : 1);
  }

  ngOnDestroy(): void {
    for (const timer of this.slideTransitionTimers.values()) window.clearTimeout(timer);
  }

  protected openImagePreview(image: CmsImage): void {
    this.previewImage.set(image);
  }

  protected closeImagePreview(): void {
    this.previewImage.set(null);
  }

  protected markImageLoaded(src: string): void {
    this.loadedImages.update((loaded) => new Set(loaded).add(src));
  }

  protected isImageLoaded(src: string): boolean {
    return this.loadedImages().has(src);
  }

  protected toggleFavorite(slug: string): void {
    this.favorites.toggle(slug);
  }

  protected isFavorite(slug: string): boolean {
    return this.favorites.isFavorite(slug);
  }

  protected tabCount(section: AdoptionSection): number {
    return this.allListings().filter((listing) => (listing.section ?? 'adoption') === section).length;
  }

  /** "Do adopcji" profiles that are not ready yet: too young, tests, castration… */
  protected isUpcoming(listing: AdoptionListing): boolean {
    if (listing.availabilityNote) return true;
    return this.dateValue(listing.availableFrom ?? null) > Date.now();
  }

  protected availabilityLabel(listing: AdoptionListing): string {
    const from = this.dateValue(listing.availableFrom ?? null);
    const available = genderForm(listing.rabbits, 'dostępny', 'dostępna', 'dostępne');
    return from > Date.now() ? `${available} od ${monthYearGenitive(from)}` : `${available} wkrótce`;
  }

  protected adoptedLabel(listing: AdoptionListing): string {
    const adopted = this.dateValue(listing.adoptedAt ?? null);
    return adopted
      ? `w nowym domu od ${monthYearGenitive(adopted)}`
      : 'w nowym domu';
  }

  protected homeBadge(listing: AdoptionListing): string {
    return genderForm(listing.rabbits, 'znalazł', 'znalazła', 'znalazły') + ' dom';
  }

  protected hasFreshUpdate(listing: AdoptionListing): boolean {
    const last = this.dateValue(listing.lastUpdateAt ?? null);
    return last > 0 && Date.now() - last < FRESH_UPDATE_DAYS * 24 * 60 * 60 * 1000;
  }

  protected traits(listing: AdoptionListing): string[] {
    return [...new Set(listing.rabbits.flatMap((rabbit) => rabbit.traits ?? []))].slice(0, 3);
  }

  protected listingsLabel(count: number): string {
    if (count === 1) return 'profil';
    const lastDigit = count % 10;
    const lastTwo = count % 100;
    return lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14) ? 'profile' : 'profili';
  }

  protected primaryRabbit(listing: AdoptionListing): AdoptionRabbit | null {
    return listing.rabbits[0] ?? null;
  }

  protected rabbitNames(listing: AdoptionListing): string {
    return listing.names.length ? listing.names.join(', ') : listing.title;
  }

  protected sexIcon(sex: string): string {
    return sex === 'female' ? 'female' : sex === 'male' ? 'male' : 'help';
  }

  protected sexLabel(sex: string): string {
    return sex === 'female' ? 'samiczka' : sex === 'male' ? 'samiec' : 'do ustalenia';
  }

  protected ageLabel(rabbit: AdoptionRabbit | null): string {
    if (!rabbit?.birthDate) return 'do ustalenia';
    const years = this.ageInYears(rabbit);
    if (years === null) return 'do ustalenia';
    if (years === 0) return 'poniżej roku';
    if (years === 1) return 'około 1 roku';
    if (years < 5) return `około ${years} lata`;
    return `około ${years} lat`;
  }

  protected allCastrated(listing: AdoptionListing): string {
    return listing.rabbits.every((rabbit) => rabbit.isCastrated) ? 'tak' : 'do ustalenia';
  }

  protected allVaccinated(listing: AdoptionListing): string {
    return listing.rabbits.every((rabbit) => rabbit.isVaccinated) ? 'tak' : 'do ustalenia';
  }

  protected hasDiseases(listing: AdoptionListing): boolean {
    return listing.rabbits.some((rabbit) => rabbit.hasDiseases);
  }

  protected healthLabel(listing: AdoptionListing): string {
    return listing.rabbits.some((rabbit) => rabbit.hasDiseases) ? 'wymaga uwagi' : 'brak znanych chorób';
  }

  protected homeLabel(rabbit: AdoptionRabbit | null): string {
    const homeTypes = this.homeTypes(rabbit);
    if (homeTypes.includes('temporary') && homeTypes.includes('permanent')) {
      return 'domu tymczasowego lub stałego';
    }
    if (homeTypes.includes('temporary')) return 'domu tymczasowego';
    return 'domu stałego';
  }

  protected regionLabel(listing: AdoptionListing): string {
    const region = listing.location?.split(',').at(-1)?.trim();
    return region || listing.regionSlug || 'do ustalenia';
  }

  private homeTypes(rabbit: AdoptionRabbit | null): AdoptionHomeType[] {
    return rabbit?.homeTypes?.length ? rabbit.homeTypes : ['permanent'];
  }

  private compareListings(a: AdoptionListing, b: AdoptionListing): number {
    switch (this.sortMode()) {
      case 'oldest':
        return this.dateValue(a.updatedAt) - this.dateValue(b.updatedAt);
      case 'age-asc':
        return this.listingAgeValue(a) - this.listingAgeValue(b);
      case 'age-desc':
        return this.listingAgeValue(b) - this.listingAgeValue(a);
      case 'newest':
      default:
        return this.dateValue(b.updatedAt) - this.dateValue(a.updatedAt);
    }
  }

  private transitionSlide(slug: string, index: number, direction: 1 | -1): void {
    const current = this.activeSlide(slug);
    this.previousSlides.update((slides) => ({ ...slides, [slug]: current }));
    this.slideDirections.update((directions) => ({ ...directions, [slug]: direction }));
    this.activeSlides.update((slides) => ({ ...slides, [slug]: index }));

    const existingTimer = this.slideTransitionTimers.get(slug);
    if (existingTimer !== undefined) window.clearTimeout(existingTimer);
    const timer = window.setTimeout(() => {
      this.previousSlides.update((slides) => {
        const next = { ...slides };
        delete next[slug];
        return next;
      });
      this.slideTransitionTimers.delete(slug);
    }, 900);
    this.slideTransitionTimers.set(slug, timer);
  }

  private listingAgeValue(listing: AdoptionListing): number {
    const ages = listing.rabbits.map((rabbit) => this.ageInYears(rabbit)).filter((age): age is number => age !== null);
    return ages.length ? Math.min(...ages) : Number.MAX_SAFE_INTEGER;
  }

  private ageBucket(rabbit: AdoptionRabbit): AgeFilter {
    const years = this.ageInYears(rabbit);
    if (years === null) return 'unknown';
    if (years < 2) return 'young';
    if (years < 6) return 'adult';
    return 'senior';
  }

  private ageInYears(rabbit: AdoptionRabbit): number | null {
    if (!rabbit.birthDate) return null;
    const birth = new Date(rabbit.birthDate);
    if (Number.isNaN(birth.getTime())) return null;
    const now = new Date();
    let years = now.getFullYear() - birth.getFullYear();
    const monthDelta = now.getMonth() - birth.getMonth();
    if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < birth.getDate())) {
      years -= 1;
    }
    return Math.max(0, years);
  }

  private dateValue(value: string | null): number {
    if (!value) return 0;
    const date = new Date(value).getTime();
    return Number.isNaN(date) ? 0 : date;
  }

  private slugify(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/ł/g, 'l')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
