import { Component, ElementRef, inject, input, viewChild } from '@angular/core';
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
export class RecommendedProductsCarouselComponent {
  readonly products = input.required<ProductSummary[]>();
  protected readonly cart = inject(CartStore);
  protected readonly favorites = inject(ProductFavoritesStore);
  private readonly track = viewChild<ElementRef<HTMLDivElement>>('track');

  protected move(direction: -1 | 1): void {
    this.track()?.nativeElement.scrollBy({ left: direction * 360, behavior: 'smooth' });
  }

  protected toggleFavorite(product: ProductSummary): void {
    this.favorites.toggle(product.id);
  }
}
