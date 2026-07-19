import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { CartItem, CartStore } from '../../core/cart.store';
import { ProductImage } from '../../core/cms-content';
import { PricePipe } from '../../core/price.pipe';
import { ProductMediaSlideshowComponent } from '../product-media-slideshow/product-media-slideshow.component';
import { ProductRatingComponent } from '../product-rating/product-rating.component';
import { SurfaceCardComponent } from '../surface-card/surface-card.component';

@Component({
  selector: 'app-cart-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule, PricePipe, ProductMediaSlideshowComponent, ProductRatingComponent, RouterLink, SurfaceCardComponent],
  templateUrl: './cart-dialog.component.html',
  styleUrl: './cart-dialog.component.css',
})
export class CartDialogComponent {
  protected readonly cart = inject(CartStore);
  private readonly dialogRef = inject(MatDialogRef<CartDialogComponent>);

  protected close(): void {
    this.dialogRef.close();
  }

  protected itemImages(item: CartItem): ProductImage[] {
    return item.gallery?.length ? item.gallery : item.longGallery?.length ? item.longGallery : item.image ? [item.image] : [];
  }

  protected lineTotal(item: CartItem): number {
    return item.priceCents * item.quantity;
  }
}
