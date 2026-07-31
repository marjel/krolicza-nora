import { Component, computed, effect, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { ProductImage } from '../../core/cms-content';
import { PreloaderComponent } from '../preloader/preloader.component';

@Component({
  selector: 'app-product-media-slideshow',
  imports: [MatIconModule, PreloaderComponent, RouterLink],
  templateUrl: './product-media-slideshow.component.html',
  styleUrl: './product-media-slideshow.component.css',
})
export class ProductMediaSlideshowComponent {
  readonly images = input<ProductImage[]>([]);
  readonly compact = input(false);
  readonly label = input('Galeria produktu');
  readonly productLink = input<string | readonly unknown[] | null>(null);

  protected readonly activeIndex = signal(0);
  protected readonly previousIndex = signal<number | null>(null);
  protected readonly slideDirection = signal<1 | -1>(1);
  protected readonly loadedImages = signal<ReadonlySet<string>>(new Set());
  protected readonly appearedSingleImages = signal<ReadonlySet<string>>(new Set());
  protected readonly hasMultipleImages = computed(() => this.images().length > 1);
  protected readonly currentIndex = computed(() => {
    const images = this.images();
    return images.length ? this.activeIndex() % images.length : 0;
  });
  protected readonly activeImage = computed(() => this.images()[this.currentIndex()] ?? null);
  private readonly clearPrevious = effect((onCleanup) => {
    const previous = this.previousIndex();
    this.currentIndex();
    if (typeof window === 'undefined' || previous === null) return;
    const timer = window.setTimeout(() => this.previousIndex.set(null), 900);
    onCleanup(() => window.clearTimeout(timer));
  });

  protected move(direction: -1 | 1): void {
    const count = this.images().length;
    if (count < 2) return;
    this.previousIndex.set(this.currentIndex());
    this.slideDirection.set(direction);
    this.activeIndex.set((this.currentIndex() + direction + count) % count);
  }

  protected select(index: number): void {
    if (index === this.currentIndex()) return;
    this.previousIndex.set(this.currentIndex());
    this.slideDirection.set(index < this.currentIndex() ? -1 : 1);
    this.activeIndex.set(index);
  }

  protected markImageLoaded(src: string): void {
    this.loadedImages.update((loaded) => new Set(loaded).add(src));
  }

  protected isImageLoaded(src: string): boolean {
    return this.loadedImages().has(src);
  }

  protected markSingleImageAppeared(src: string): void {
    if (this.hasMultipleImages()) return;
    this.appearedSingleImages.update((appeared) => new Set(appeared).add(src));
  }

  protected hasSingleImageAppeared(src: string): boolean {
    return this.appearedSingleImages().has(src);
  }

}
