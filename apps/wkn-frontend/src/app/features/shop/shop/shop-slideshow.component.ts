import { Component, computed, effect, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { ShopContent } from '../../../core/cms-content';
import { PreloaderComponent } from '../../../shared/preloader/preloader.component';

@Component({
  selector: 'app-shop-slideshow',
  imports: [MatIconModule, PreloaderComponent, RouterLink],
  templateUrl: './shop-slideshow.component.html',
  styleUrl: './shop-slideshow.component.css',
})
export class ShopSlideshowComponent {
  readonly content = input.required<ShopContent>();
  protected readonly activeIndex = signal(0);
  protected readonly loadedImages = signal<ReadonlySet<string>>(new Set());
  protected readonly slides = computed(() => this.content().slideshow ?? []);
  protected readonly activeSlide = computed(() => this.slides()[this.activeIndex()] ?? null);

  private readonly autoAdvance = effect((onCleanup) => {
    const interval = Math.max(0, Number(this.content().slideshowIntervalSeconds ?? 10));
    const count = this.slides().length;
    this.activeIndex();
    if (typeof window === 'undefined' || interval <= 0 || count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setTimeout(() => this.move(1), interval * 1000);
    onCleanup(() => window.clearTimeout(timer));
  });

  protected move(offset: number): void {
    const count = this.slides().length;
    if (count < 2) return;
    this.activeIndex.set((this.activeIndex() + offset + count) % count);
  }

  protected select(index: number): void {
    if (index >= 0 && index < this.slides().length) this.activeIndex.set(index);
  }

  protected markImageLoaded(src: string): void {
    this.loadedImages.update((loaded) => new Set(loaded).add(src));
  }

  protected isImageLoaded(src: string): boolean {
    return this.loadedImages().has(src);
  }
}
