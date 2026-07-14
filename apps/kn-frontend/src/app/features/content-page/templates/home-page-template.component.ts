import { Component, ElementRef, computed, effect, input, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ContentAsideComponent, ContentTagsComponent } from '@krolicza-nora/ui';
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { CmsPageContent } from '../../../core/cms-content';
import { PreloaderComponent } from '../../../shared/preloader/preloader.component';
import { SitePageTemplateComponent } from './site-page-template.component';

gsap.registerPlugin(SplitText);

@Component({
  selector: 'app-home-page-template',
  imports: [MatIconModule, ContentAsideComponent, ContentTagsComponent, PreloaderComponent, SitePageTemplateComponent],
  templateUrl: './home-page-template.component.html',
  styleUrl: './home-page-template.component.css',
})
export class HomePageTemplateComponent {
  readonly content = input.required<CmsPageContent>();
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
}
