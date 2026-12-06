import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';

import { AdoptionFavoritesStore } from '../../../core/adoption-favorites.store';
import { AdoptionListing, AdoptionRabbit, CmsImage, imageFocus } from '../../../core/cms-content';
import { ContentApiService } from '../../../core/content-api.service';
import { PreloaderComponent } from '../../../shared/preloader/preloader.component';

@Component({
  selector: 'app-adoption-detail-page',
  imports: [MatIconModule, NgTemplateOutlet, PreloaderComponent, RouterLink],
  templateUrl: './adoption-detail.page.html',
  styleUrl: './adoption-detail.page.css',
})
export class AdoptionDetailPage {
  protected readonly imageFocus = imageFocus;
  private readonly route = inject(ActivatedRoute);
  private readonly contentApi = inject(ContentApiService);
  private readonly slideTransitionTimers = new Map<string, number>();
  protected readonly favorites = inject(AdoptionFavoritesStore);
  private readonly regionLabels: Record<string, string> = {
    dolnoslaskie: 'Dolnośląskie',
    'kujawsko-pomorskie': 'Kujawsko-pomorskie',
    lubelskie: 'Lubelskie',
    lubuskie: 'Lubuskie',
    lodzkie: 'Łódzkie',
    malopolskie: 'Małopolskie',
    mazowieckie: 'Mazowieckie',
    opolskie: 'Opolskie',
    podkarpackie: 'Podkarpackie',
    podlaskie: 'Podlaskie',
    pomorskie: 'Pomorskie',
    slaskie: 'Śląskie',
    swietokrzyskie: 'Świętokrzyskie',
    'warminsko-mazurskie': 'Warmińsko-mazurskie',
    wielkopolskie: 'Wielkopolskie',
    zachodniopomorskie: 'Zachodniopomorskie',
  };
  private readonly emptyListing: AdoptionListing = {
    slug: '',
    title: '',
    names: [],
    organization: '',
    contactEmail: 'fundacja@krolicza-nora.com.pl',
    contactPhone: '+48 787 569 833',
    rabbits: [],
    updatedAt: null,
  };
  protected readonly activeImageIndexes = signal<Record<string, number>>({});
  protected readonly previousImageIndexes = signal<Record<string, number>>({});
  protected readonly imageDirections = signal<Record<string, 1 | -1>>({});
  protected readonly loadedImages = signal<ReadonlySet<string>>(new Set());
  protected readonly previewImage = signal<CmsImage | null>(null);
  protected readonly listing = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get('slug') ?? ''),
      switchMap((slug) => this.contentApi.getAdoption(slug)),
    ),
    { initialValue: this.emptyListing },
  );
  protected readonly currentListing = computed(() => this.listing() ?? this.emptyListing);
  protected readonly title = computed(() => this.currentListing().title || this.currentListing().names.join(', '));
  protected readonly contactEmail = computed(() => this.currentListing().contactEmail || 'fundacja@krolicza-nora.com.pl');

  protected activeImage(name: string): number {
    return this.activeImageIndexes()[name] ?? 0;
  }

  protected previousImage(name: string): number | null {
    return this.previousImageIndexes()[name] ?? null;
  }

  protected imageDirection(name: string): 1 | -1 {
    return this.imageDirections()[name] ?? 1;
  }

  protected setActiveImage(name: string, index: number): void {
    const current = this.activeImage(name);
    if (index === current) return;
    this.transitionImage(name, index, index < current ? -1 : 1);
  }

  protected moveImage(name: string, count: number, step: number): void {
    if (count < 2) return;
    const current = this.activeImage(name);
    this.transitionImage(name, (current + step + count) % count, step < 0 ? -1 : 1);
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

  protected ageLabel(rabbit: AdoptionRabbit): string {
    if (!rabbit.birthDate) return 'do ustalenia';
    const birth = new Date(rabbit.birthDate);
    if (Number.isNaN(birth.getTime())) return 'do ustalenia';
    const now = new Date();
    let years = now.getFullYear() - birth.getFullYear();
    const monthDelta = now.getMonth() - birth.getMonth();
    if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < birth.getDate())) years -= 1;
    if (years <= 0) return 'poniżej roku';
    if (years === 1) return 'około 1 roku';
    if (years < 5) return `około ${years} lata`;
    return `około ${years} lat`;
  }

  protected homeLabel(rabbit: AdoptionRabbit): string {
    const homeTypes = rabbit.homeTypes?.length ? rabbit.homeTypes : ['permanent'];
    if (homeTypes.includes('temporary') && homeTypes.includes('permanent')) return 'tymczasowego lub stałego';
    if (homeTypes.includes('temporary')) return 'tymczasowego';
    return 'stałego';
  }

    protected seekingHomeLabel(rabbit: AdoptionRabbit): string {
    const homeTypes = rabbit.homeTypes?.length ? rabbit.homeTypes : ['permanent'];
    const prefix = this.currentListing().rabbits.length > 1 ? 'szukaj\u0105 domu' : 'szuka domu';
    if (homeTypes.includes('temporary') && homeTypes.includes('permanent')) return prefix + ' sta\u0142ego lub tymczasowego';
    if (homeTypes.includes('temporary')) return prefix + ' tymczasowego';
    return prefix + ' sta\u0142ego';
  }

  protected healthLabel(rabbit: AdoptionRabbit): string {
    return rabbit.hasDiseases ? 'wymaga uwagi' : 'brak znanych chorób';
  }

  protected regionLabel(): string {
    const slug = this.currentListing().regionSlug;
    return slug ? this.regionLabels[slug] ?? slug : 'do ustalenia';
  }

  protected toggleFavorite(): void {
    this.favorites.toggle(this.currentListing().slug);
  }

  protected isFavorite(): boolean {
    return this.favorites.isFavorite(this.currentListing().slug);
  }

  private transitionImage(name: string, index: number, direction: 1 | -1): void {
    const current = this.activeImage(name);
    this.previousImageIndexes.update((indexes) => ({ ...indexes, [name]: current }));
    this.imageDirections.update((directions) => ({ ...directions, [name]: direction }));
    this.activeImageIndexes.update((indexes) => ({ ...indexes, [name]: index }));

    const existingTimer = this.slideTransitionTimers.get(name);
    if (existingTimer !== undefined) window.clearTimeout(existingTimer);
    const timer = window.setTimeout(() => {
      this.previousImageIndexes.update((indexes) => {
        const next = { ...indexes };
        delete next[name];
        return next;
      });
      this.slideTransitionTimers.delete(name);
    }, 900);
    this.slideTransitionTimers.set(name, timer);
  }

  protected sexLabel(sex: string): string {
    return sex === 'female' ? 'samiczka' : sex === 'male' ? 'samiec' : 'płeć do ustalenia';
  }

  protected sexSymbol(sex: string): string {
    return sex === 'female' ? '\u2640' : sex === 'male' ? '\u2642' : '';
  }

  protected telHref(phone: string): string {
    return 'tel:' + phone.replace(/[^\d+]/g, '');
  }

  protected sexIcon(sex: string): string {
    return sex === 'female' ? 'female' : sex === 'male' ? 'male' : 'help';
  }
}
