import { Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { CartStore } from '../../core/cart.store';
import { ProductSummary } from '../../core/cms-content';
import { PricePipe } from '../../core/price.pipe';
import { ProductFavoritesStore } from '../../core/product-favorites.store';

@Component({
  selector: 'app-product-short-footer',
  imports: [MatButtonModule, MatIconModule, PricePipe, RouterLink],
  templateUrl: './product-short-footer.component.html',
})
export class ProductShortFooterComponent {
  readonly product = input.required<ProductSummary>();
  protected readonly cart = inject(CartStore);
  protected readonly favorites = inject(ProductFavoritesStore);

  protected isAvailable(): boolean {
    return this.product().availability === 'AVAILABLE';
  }

  protected toggleFavorite(): void {
    this.favorites.toggle(this.product().id);
  }
}
