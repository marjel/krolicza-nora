import { afterNextRender, Component, computed, effect, ElementRef, inject, input, model, OnDestroy, output, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { CartStore } from '../../../core/cart.store';
import { ProductSummary } from '../../../core/cms-content';
import { PricePipe } from '../../../core/price.pipe';
import { ProductFavoritesStore } from '../../../core/product-favorites.store';
import { ProductMediaSlideshowComponent } from '../../../shared/product-media-slideshow/product-media-slideshow.component';
import { ProductRatingComponent } from '../../../shared/product-rating/product-rating.component';

@Component({
  selector: 'app-recommended-products-carousel',
  imports: [MatIconModule, PricePipe, ProductMediaSlideshowComponent, ProductRatingComponent, RouterLink],
  templateUrl: './recommended-products-carousel.component.html',
  styleUrl: './recommended-products-carousel.component.css',
})
export class RecommendedProductsCarouselComponent implements OnDestroy {
  readonly products = input.required<ProductSummary[]>();
  readonly intervalSeconds = input(3);
  readonly playing = model(true);
  readonly carouselEnabledChange = output<boolean>();
  protected readonly cart = inject(CartStore);
  protected readonly favorites = inject(ProductFavoritesStore);
  protected readonly canCarousel = signal(false);
  protected readonly activeIndex = signal(0);
  private readonly draggingScrollbar = signal(false);
  private readonly manualSequenceActive = signal(false);
  private readonly autoplayRevision = signal(0);
  private readonly autoplayDirection = signal<-1 | 1>(1);
  protected readonly renderedProducts = computed(() => {
    const products = this.products();
    return this.canCarousel() ? [...products, ...products, ...products] : products;
  });
  protected readonly thumbWidth = computed(() => Math.min(100, Math.max(8, this.visibleRatio() * 100)));
  protected readonly thumbLeft = computed(() => {
    const count = this.products().length;
    return count > 1 ? (this.activeIndex() / (count - 1)) * (100 - this.thumbWidth()) : 0;
  });

  private readonly track = viewChild<ElementRef<HTMLDivElement>>('track');
  private readonly visibleRatio = signal(1);
  private step = 0;
  private visualIndex = 0;
  private animationFrame?: number;
  private resizeObserver?: ResizeObserver;
  private measuringTimer?: ReturnType<typeof setTimeout>;
  private dragStartX = 0;
  private dragLastX = 0;
  private dragMoved = false;
  private readonly queuedDirections: Array<-1 | 1> = [];

  constructor() {
    afterNextRender(() => {
      const track = this.track()?.nativeElement;
      if (!track) return;
      this.resizeObserver = new ResizeObserver(() => this.scheduleMeasure());
      this.resizeObserver.observe(track);
      this.scheduleMeasure();
    });

    effect((onCleanup) => {
      const interval = Math.max(0, Number(this.intervalSeconds()) || 0);
      this.autoplayRevision();
      if (
        !this.canCarousel()
        || !this.playing()
        || this.draggingScrollbar()
        || this.manualSequenceActive()
        || interval === 0
      ) return;
      const timer = setTimeout(() => {
        this.move(this.autoplayDirection(), true);
      }, interval * 1000);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected manualMove(direction: -1 | 1): void {
    this.autoplayDirection.set(direction);
    this.manualSequenceActive.set(true);
    this.queueMove(direction);
  }

  protected move(direction: -1 | 1, continueAutoplay = false): void {
    if (!this.canCarousel() || this.animationFrame !== undefined) return;
    const count = this.products().length;
    const target = this.visualIndex + direction;
    this.activeIndex.set((this.activeIndex() + direction + count) % count);
    this.animateTo(target, () => {
      if (target < count) this.jumpTo(target + count);
      else if (target >= count * 2) this.jumpTo(target - count);
      if (continueAutoplay) this.restartAutoplayCountdown();
    });
  }

  protected scrollbarPointerStart(event: PointerEvent): void {
    this.dragStartX = event.clientX;
    this.dragLastX = event.clientX;
    this.dragMoved = false;
    this.draggingScrollbar.set(true);
    this.manualSequenceActive.set(true);
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  protected scrollbarPointerMove(event: PointerEvent): void {
    if (!this.draggingScrollbar()) return;
    const distance = event.clientX - this.dragLastX;
    const stepThreshold = 24;
    const steps = Math.floor(Math.abs(distance) / stepThreshold);
    if (!steps) return;
    this.dragMoved = true;
    const direction = distance > 0 ? 1 : -1;
    this.autoplayDirection.set(direction);
    this.dragLastX += direction * steps * stepThreshold;
    for (let step = 0; step < steps; step += 1) this.queueMove(direction);
  }

  protected scrollbarPointerEnd(event: PointerEvent): void {
    const target = event.currentTarget as HTMLElement;
    if (!this.dragMoved) {
      const bounds = target.getBoundingClientRect();
      const thumbCenter = bounds.left + bounds.width * ((this.thumbLeft() + this.thumbWidth() / 2) / 100);
      const direction = event.clientX >= thumbCenter ? 1 : -1;
      this.autoplayDirection.set(direction);
      this.queueMove(direction);
    }
    this.dragStartX = 0;
    this.dragLastX = 0;
    this.dragMoved = false;
    this.draggingScrollbar.set(false);
    this.queuedDirections.length = 0;
    if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
    this.finishManualSequenceIfIdle();
  }

  protected toggleFavorite(product: ProductSummary): void {
    this.favorites.toggle(product.id);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    if (this.animationFrame !== undefined) cancelAnimationFrame(this.animationFrame);
    if (this.measuringTimer) clearTimeout(this.measuringTimer);
  }

  private scheduleMeasure(): void {
    if (this.measuringTimer) clearTimeout(this.measuringTimer);
    this.measuringTimer = setTimeout(() => this.measure(), 0);
  }

  private restartAutoplayCountdown(): void {
    this.autoplayRevision.update((revision) => revision + 1);
  }

  private measure(): void {
    const track = this.track()?.nativeElement;
    const card = track?.querySelector<HTMLElement>('.recommended-product-card');
    if (!track || !card || !this.products().length) return;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap || '0');
    this.step = card.getBoundingClientRect().width + gap;
    const originalWidth = this.step * this.products().length - gap;
    const shouldCarousel = originalWidth > track.clientWidth + 1;
    this.visibleRatio.set(Math.min(1, track.clientWidth / Math.max(originalWidth, 1)));
    if (this.canCarousel() !== shouldCarousel) {
      this.canCarousel.set(shouldCarousel);
      this.carouselEnabledChange.emit(shouldCarousel);
      this.scheduleMeasure();
      return;
    }
    if (shouldCarousel) this.jumpTo(this.products().length + this.activeIndex());
    else this.jumpTo(0);
  }

  private animateTo(targetIndex: number, done: () => void): void {
    const track = this.track()?.nativeElement;
    if (!track || !this.step) return;
    const start = track.scrollLeft;
    const destination = targetIndex * this.step;
    const distance = destination - start;
    const startedAt = performance.now();
    const duration = 720;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      track.scrollLeft = start + distance * eased;
      if (progress < 1) this.animationFrame = requestAnimationFrame(tick);
      else {
        this.animationFrame = undefined;
        this.visualIndex = targetIndex;
        done();
        this.runQueuedMove();
      }
    };
    this.animationFrame = requestAnimationFrame(tick);
  }

  private jumpTo(index: number): void {
    const track = this.track()?.nativeElement;
    if (!track) return;
    this.visualIndex = index;
    track.scrollLeft = index * this.step;
  }

  private queueMove(direction: -1 | 1): void {
    if (this.animationFrame === undefined && !this.queuedDirections.length) {
      this.move(direction);
      return;
    }
    if (this.queuedDirections.length < this.products().length * 2) this.queuedDirections.push(direction);
  }

  private runQueuedMove(): void {
    const direction = this.queuedDirections.shift();
    if (direction) {
      this.move(direction);
      return;
    }
    this.finishManualSequenceIfIdle();
  }

  private finishManualSequenceIfIdle(): void {
    if (
      !this.manualSequenceActive()
      || this.draggingScrollbar()
      || this.animationFrame !== undefined
      || this.queuedDirections.length
    ) return;
    this.manualSequenceActive.set(false);
    this.restartAutoplayCountdown();
  }
}
