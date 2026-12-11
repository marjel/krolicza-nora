import { Component, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ContentAsideComponent, ContentTagsComponent } from '@krolicza-nora/ui';
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { AdoptionRabbit, CmsPageContent, imageFocus } from '../../../core/cms-content';
import { ContentApiService } from '../../../core/content-api.service';
import { SiteContactsStore } from '../../../core/site-contacts.store';
import { ShellTextService } from '../../../layout/shell-text.service';
import { PreloaderComponent } from '../../../shared/preloader/preloader.component';
import { SitePageTemplateComponent } from './site-page-template.component';

gsap.registerPlugin(SplitText);

@Component({
  selector: 'app-home-page-template',
  imports: [MatIconModule, RouterLink, ContentAsideComponent, ContentTagsComponent, PreloaderComponent, SitePageTemplateComponent],
  templateUrl: './home-page-template.component.html',
  styleUrl: './home-page-template.component.css',
})
export class HomePageTemplateComponent {
  protected readonly imageFocus = imageFocus;
  readonly content = input.required<CmsPageContent>();
  private readonly contentApi = inject(ContentApiService);
  protected readonly text = inject(ShellTextService).text;
  /** The urgent tile shows the "Pilna pomoc" page: its eyebrow and first paragraph, as in the footer. */
  protected readonly contacts = inject(SiteContactsStore);
  private readonly blog = toSignal(this.contentApi.getBlog(), { initialValue: null });
  private readonly adoptions = toSignal(this.contentApi.getAdoptions(), { initialValue: null });

  // Hero buttons come from the CMS (main buttons of the home page); defaults only when none are set.
  protected readonly heroButtons = computed(() => {
    const buttons = (this.content().main?.buttons ?? []).filter((button) => button.label && button.url);
    return buttons.length
      ? buttons.slice(0, 2)
      : [
          { label: 'Poznaj króliki', url: '/adopcje/kroliczki' },
          { label: 'Czytaj bloga', url: '/blog' },
        ];
  });
  private readonly articlesByDate = computed(() =>
    [...(this.blog()?.articles ?? [])].sort((a, b) => (b.publishedAt ?? b.updatedAt ?? '').localeCompare(a.publishedAt ?? a.updatedAt ?? '')),
  );
  protected readonly latestArticle = computed(() => this.articlesByDate()[0] ?? null);
  protected readonly moreArticles = computed(() => this.articlesByDate().slice(1, 5));
  protected readonly rabbits = computed(() =>
    (this.adoptions()?.listings ?? []).flatMap((listing) =>
      listing.rabbits.slice(0, 1).map((rabbit) => ({
        slug: listing.slug,
        name: listing.rabbits.length > 1 ? listing.names.join(' i ') : rabbit.name,
        sex: listing.rabbits.length > 1 ? '' : rabbit.sex === 'female' ? '♀' : rabbit.sex === 'male' ? '♂' : '',
        image: rabbit.images[0]?.src ?? null,
        imagePosition: imageFocus(rabbit.images[0]),
        details: [this.age(rabbit), listing.location].filter(Boolean).join(' · '),
      })),
    ),
  );
  private readonly slideshowBackdrop = viewChild<ElementRef<HTMLElement>>('slideshowBackdrop');
  private readonly slideshowText = viewChild<ElementRef<HTMLElement>>('slideshowText');
  private readonly slideshowAction = viewChild<ElementRef<HTMLElement>>('slideshowAction');
  protected readonly activeIndex = signal(0);
  protected readonly previousIndex = signal<number | null>(null);
  protected readonly slideDirection = signal<1 | -1>(1);
  protected readonly loadedSlideImages = signal<ReadonlySet<string>>(new Set());
  protected readonly slides = computed(() => this.content().slideshow ?? []);
  protected readonly currentIndex = computed(() => {
    const length = this.slides().length;
    return length ? this.activeIndex() % length : 0;
  });
  protected readonly activeSlide = computed(() => {
    const slides = this.slides();
    return slides.length ? slides[this.currentIndex()] : null;
  });
  private readonly autoAdvance = effect((onCleanup) => {
    const seconds = Math.max(0, Number(this.content().slideshowIntervalSeconds ?? 10));
    const slideCount = this.slides().length;
    this.currentIndex();
    if (
      typeof window === 'undefined'
      || seconds <= 0
      || slideCount < 2
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) return;

    const timer = window.setTimeout(() => this.move(1), seconds * 1000);
    onCleanup(() => window.clearTimeout(timer));
  });
  private readonly clearPreviousSlide = effect((onCleanup) => {
    const previous = this.previousIndex();
    this.currentIndex();
    if (typeof window === 'undefined' || previous === null) return;

    const timer = window.setTimeout(() => this.previousIndex.set(null), 900);
    onCleanup(() => window.clearTimeout(timer));
  });
  private readonly animateOverlay = effect((onCleanup) => {
    const slideIndex = this.currentIndex();
    const backdrop = this.slideshowBackdrop()?.nativeElement;
    const text = this.slideshowText()?.nativeElement;
    const action = this.slideshowAction()?.nativeElement;
    if (
      typeof window === 'undefined'
      || (!backdrop && !text && !action)
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) return;

    let split: SplitText | undefined;
    let animation: gsap.core.Timeline | undefined;
    const frame = window.requestAnimationFrame(() => {
      animation = gsap.timeline({ delay: 1.9 });

      if (backdrop) {
        animation.from(backdrop, {
          scaleX: 0.12,
          scaleY: 0.18,
          autoAlpha: 0,
          duration: 0.55,
          ease: 'power3.out',
        }, 0);
      }

      if (text?.textContent?.trim()) {
        split = SplitText.create(text, {
          type: 'words',
          wordsClass: 'home-slideshow-word',
        });
        if (window.matchMedia('(max-width: 720px)').matches) {
          for (const word of split.words) {
            const wordElement = word as HTMLElement;
            wordElement.style.lineHeight = 'inherit';
            wordElement.style.verticalAlign = 'top';
          }
        }
        animation.from(split.words, {
          yPercent: 115,
          autoAlpha: 0,
          rotationX: -35,
          transformOrigin: '50% 100%',
          duration: 0.65,
          ease: 'back.out(1.35)',
          stagger: { amount: 0.35 },
        }, 0);
      }

      if (action) {
        animation.from(action, {
          y: 18,
          autoAlpha: 0,
          duration: 0.45,
          ease: 'power3.out',
        }, text?.textContent?.trim() ? '-=0.25' : 0);
      }
    });

    onCleanup(() => {
      window.cancelAnimationFrame(frame);
      animation?.revert();
      if (text?.dataset['slideIndex'] === String(slideIndex)) split?.revert();
    });
  });

  protected move(offset: number): void {
    const length = this.slides().length;
    if (length < 2) return;
    this.previousIndex.set(this.currentIndex());
    this.slideDirection.set(offset < 0 ? -1 : 1);
    this.activeIndex.set((this.currentIndex() + offset + length) % length);
  }

  protected select(index: number): void {
    if (index < 0 || index >= this.slides().length || index === this.currentIndex()) return;
    this.previousIndex.set(this.currentIndex());
    this.slideDirection.set(index < this.currentIndex() ? -1 : 1);
    this.activeIndex.set(index);
  }

  protected hasOverlay(): boolean {
    const slide = this.activeSlide();
    return Boolean(slide?.body || slide?.button?.label);
  }

  protected markSlideImageLoaded(src: string): void {
    this.loadedSlideImages.update((loaded) => new Set(loaded).add(src));
  }

  protected isSlideImageLoaded(src: string): boolean {
    return this.loadedSlideImages().has(src);
  }

  protected plainText(value: string | null | undefined): string {
    return (value ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  }

  private age(rabbit: AdoptionRabbit): string {
    if (!rabbit.birthDate) return '';
    const months = Math.floor((Date.now() - new Date(rabbit.birthDate).getTime()) / (30.44 * 24 * 3600 * 1000));
    if (Number.isNaN(months) || months < 0) return '';
    if (months < 12) return months <= 1 ? 'ok. 1 miesiąca' : `ok. ${months} mies.`;
    const years = Math.round(months / 12);
    return years === 1 ? 'ok. 1 roku' : `ok. ${years} lat`;
  }
}
