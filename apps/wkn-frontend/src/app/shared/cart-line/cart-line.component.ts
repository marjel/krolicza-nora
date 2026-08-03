import { Component, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { CartItem, CartStore } from '../../core/cart.store';
import { ProductImage } from '../../core/cms-content';
import { PricePipe } from '../../core/price.pipe';
import { ProductMediaSlideshowComponent } from '../product-media-slideshow/product-media-slideshow.component';
import { ProductRatingComponent } from '../product-rating/product-rating.component';
import { SurfaceCardComponent } from '../surface-card/surface-card.component';

@Component({ selector: 'app-cart-line', imports: [MatIconModule, PricePipe, ProductMediaSlideshowComponent, ProductRatingComponent, SurfaceCardComponent], templateUrl: './cart-line.component.html', styleUrl: './cart-line.component.css' })
export class CartLineComponent {
  readonly item = input.required<CartItem>();
  readonly showRating = input(true);
  readonly showTags = input(true);
  protected readonly cart = inject(CartStore);
  protected itemImages(): ProductImage[] { const item = this.item(); return item.gallery?.length ? item.gallery : item.longGallery?.length ? item.longGallery : item.image ? [item.image] : []; }
  protected lineTotal(): number { return this.item().priceCents * this.item().quantity; }
}
