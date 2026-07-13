import { Component, computed, effect, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ContentAsideComponent, ContentTagsComponent } from '@krolicza-nora/ui';
import { CmsPageContent } from '../../../core/cms-content';
import { SitePageTemplateComponent } from './site-page-template.component';

@Component({
  selector: 'app-home-page-template',
  imports: [MatIconModule, ContentAsideComponent, ContentTagsComponent, SitePageTemplateComponent],
  templateUrl: './home-page-template.component.html',
  styleUrl: './home-page-template.component.css',
})
export class HomePageTemplateComponent {
  readonly content = input.required<CmsPageContent>();
  protected readonly activeIndex = signal(0);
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
    const seconds = Math.max(0, Number(this.content().slideshowIntervalSeconds ?? 1));
    const slideCount = this.slides().length;
    if (
      typeof window === 'undefined'
      || seconds <= 0
      || slideCount < 2
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) return;

    const timer = window.setInterval(() => this.move(1), seconds * 1000);
    onCleanup(() => window.clearInterval(timer));
  });

  protected move(offset: number): void {
    const length = this.slides().length;
    if (length < 2) return;
    this.activeIndex.set((this.currentIndex() + offset + length) % length);
  }

  protected select(index: number): void {
    if (index >= 0 && index < this.slides().length) this.activeIndex.set(index);
  }

  protected hasOverlay(): boolean {
    const slide = this.activeSlide();
    return Boolean(slide?.body || slide?.button?.label);
  }
}
