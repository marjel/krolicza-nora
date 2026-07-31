import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { RouterLink } from '@angular/router';
import { forkJoin, map, of, switchMap } from 'rxjs';

import { ContentApiService } from '../../../core/content-api.service';
import { CommerceApiService } from '../../../core/commerce-api.service';
import { CartDialogService } from '../../../core/cart-dialog.service';
import { CategoryNode, ProductSummary } from '../../../core/cms-content';
import { fallbackProducts, fallbackShopContent } from '../../../core/cms-fallback.data';
import { ContentAsideComponent } from '@krolicza-nora/ui';
import { ShopSlideshowComponent } from './shop-slideshow.component';
import { RecommendedProductsCarouselComponent } from './recommended-products-carousel.component';

@Component({
  selector: 'app-shop-page',
  imports: [MatButtonModule, MatIconModule, MatSlideToggleModule, RouterLink, ContentAsideComponent, RecommendedProductsCarouselComponent, ShopSlideshowComponent],
  templateUrl: './shop.page.html',
})
export class ShopPage {
  private readonly contentApi = inject(ContentApiService);
  private readonly commerceApi = inject(CommerceApiService);
  protected readonly cartDialog = inject(CartDialogService);
  protected readonly recommendedCarouselPlaying = signal(true);
  protected readonly recommendedCarouselEnabled = signal(false);
  protected readonly content = toSignal(this.contentApi.getShop(), { initialValue: fallbackShopContent });
  protected readonly recommendedProducts = toSignal(this.contentApi.getShop().pipe(
    switchMap((shop) => {
      const slugs = this.categorySlugs(shop.categories);
      return slugs.length ? forkJoin(slugs.map((slug) => this.commerceApi.getCategory(slug))) : of([]);
    }),
    map((categories) => {
      const products = new Map<string, ProductSummary>();
      for (const category of categories) {
        for (const product of category.products ?? []) products.set(product.id, product);
      }
      return [...products.values()].sort((first, second) => {
        const firstRecommended = (first.tags ?? []).some((tag) => tag.includes('polec')) ? 1 : 0;
        const secondRecommended = (second.tags ?? []).some((tag) => tag.includes('polec')) ? 1 : 0;
        return secondRecommended - firstRecommended;
      }).slice(0, 10);
    }),
  ), { initialValue: fallbackProducts });

  private categorySlugs(nodes: CategoryNode[]): string[] {
    return nodes.flatMap((node) => [node.slug, ...this.categorySlugs(node.children ?? [])]);
  }
}
