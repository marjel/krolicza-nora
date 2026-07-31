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
  protected readonly draggedThumbLeft = signal<number | null>(null);
  private readonly manualSequenceActive = signal(false);
  private readonly autoplayRevision = signal(0);
  private readonly autoplayDirection = signal<-1 | 1>(1);
  protected readonly renderedProducts = computed(() => {
    const products = this.products();
    return this.canCarousel() ? [...products, ...products, ...products] : products;
  });
  protected readonly thumbWidth = computed(() => Math.min(100, Math.max(8, this.visibleRatio() * 100)));
  protected readonly thumbLeft = computed(() => {
    const draggedLeft = this.draggedThumbLeft();
    if (draggedLeft !== null) return draggedLeft;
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
  private dragPointerOffset = 0;
  private pendingDragTargetIndex: number | null = null;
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

  private moveToProductIndex(targetIndex: number): void {
    if (!this.canCarousel() || this.animationFrame !== undefined) return;
    const count = this.products().length;
    const distance = targetIndex - this.activeIndex();
    if (!distance) {
      this.runQueuedMove();
      return;
    }
    const target = this.visualIndex + distance;
    this.activeIndex.set(targetIndex);
    this.animateTo(target, () => {
      if (target < count) this.jumpTo(target + count);
      else if (target >= count * 2) this.jumpTo(target - count);
    });
  }

  protected scrollbarPointerStart(event: PointerEvent): void {
    this.draggingScrollbar.set(true);
    this.manualSequenceActive.set(true);
    const target = event.currentTarget as HTMLElement;
    const bounds = target.getBoundingClientRect();
    const pointerPosition = ((event.clientX - bounds.left) / bounds.width) * 100;
    const currentLeft = this.thumbLeft();
    const currentRight = currentLeft + this.thumbWidth();
    this.dragPointerOffset = pointerPosition >= currentLeft && pointerPosition <= currentRight
      ? pointerPosition - currentLeft
      : this.thumbWidth() / 2;
    target.setPointerCapture(event.pointerId);
    this.queueMovesToPointer(event);
  }

  protected scrollbarPointerMove(event: PointerEvent): void {
    if (!this.draggingScrollbar()) return;
    this.queueMovesToPointer(event);
  }

  protected scrollbarPointerEnd(event: PointerEvent): void {
    const target = event.currentTarget as HTMLElement;
    this.queueMovesToPointer(event);
    this.draggingScrollbar.set(false);
    this.dragPointerOffset = 0;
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

  private queueMovesToPointer(event: PointerEvent): void {
    const target = event.currentTarget as HTMLElement;
    const bounds = target.getBoundingClientRect();
    const count = this.products().length;
    if (count < 2 || bounds.width <= 0) return;

    const pointerPosition = ((event.clientX - bounds.left) / bounds.width) * 100;
    const availableWidth = 100 - this.thumbWidth();
    const thumbLeft = Math.min(availableWidth, Math.max(0, pointerPosition - this.dragPointerOffset));
    this.draggedThumbLeft.set(thumbLeft);
    const targetIndex = availableWidth > 0
      ? Math.round((thumbLeft / availableWidth) * (count - 1))
      : 0;
    const distance = targetIndex - this.activeIndex();
    this.queuedDirections.length = 0;
    if (!distance) {
      this.pendingDragTargetIndex = null;
      return;
    }

    const direction: -1 | 1 = distance > 0 ? 1 : -1;
    this.autoplayDirection.set(direction);
    if (this.animationFrame !== undefined) {
      this.pendingDragTargetIndex = targetIndex;
      return;
    }
    this.pendingDragTargetIndex = null;
    this.moveToProductIndex(targetIndex);
  }

  private runQueuedMove(): void {
    if (this.pendingDragTargetIndex !== null) {
      const targetIndex = this.pendingDragTargetIndex;
      this.pendingDragTargetIndex = null;
      this.moveToProductIndex(targetIndex);
      return;
    }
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
      || this.pendingDragTargetIndex !== null
      || this.queuedDirections.length
    ) return;
    this.manualSequenceActive.set(false);
    this.draggedThumbLeft.set(null);
    this.restartAutoplayCountdown();
  }
}
