import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';

import { CartStore } from '../../../core/cart.store';
import { CartDialogService } from '../../../core/cart-dialog.service';
import { fallbackProductDetail } from '../../../core/cms-fallback.data';
import { ContentApiService } from '../../../core/content-api.service';
import { PricePipe } from '../../../core/price.pipe';
import { ProductFavoritesStore } from '../../../core/product-favorites.store';
import { ProductMediaSlideshowComponent } from '../../../shared/product-media-slideshow/product-media-slideshow.component';

@Component({
  selector: 'app-product-detail-page',
  imports: [MatButtonModule, MatIconModule, PricePipe, ProductMediaSlideshowComponent, RouterLink],
  templateUrl: './product-detail.page.html',
})
export class ProductDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly contentApi = inject(ContentApiService);
  protected readonly cart = inject(CartStore);
  protected readonly cartDialog = inject(CartDialogService);
  protected readonly favorites = inject(ProductFavoritesStore);
  protected readonly product = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get('id') ?? 'hay-1'),
      switchMap((id) => this.contentApi.getProduct(id)),
    ),
    { initialValue: fallbackProductDetail(this.route.snapshot.paramMap.get('id') ?? 'hay-1') },
  );

  protected categoryPath(): string {
    return `/kategoria/${this.product().categorySlug}`;
  }

  protected toggleFavorite(): void {
    this.favorites.toggle(this.product().id);
  }

  protected isAvailable(): boolean {
    return this.product().availability === 'AVAILABLE';
  }
}
