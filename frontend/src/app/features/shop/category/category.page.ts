import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';

import { CartStore } from '../../../core/cart.store';
import { ProductImage, ProductSummary } from '../../../core/cms-content';
import { fallbackCategoryContent } from '../../../core/cms-fallback.data';
import { ContentApiService } from '../../../core/content-api.service';
import { PricePipe } from '../../../core/price.pipe';
import { SurfaceCardComponent } from '../../../shared/surface-card/surface-card.component';

@Component({
  selector: 'app-category-page',
  imports: [MatButtonModule, MatCheckboxModule, MatIconModule, PricePipe, RouterLink, SurfaceCardComponent],
  templateUrl: './category.page.html',
})
export class CategoryPage {
  private readonly route = inject(ActivatedRoute);
  private readonly contentApi = inject(ContentApiService);
  protected readonly cart = inject(CartStore);
  protected readonly content = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get('slug') ?? 'kategoria'),
      switchMap((slug) => this.contentApi.getCategory(slug)),
    ),
    { initialValue: fallbackCategoryContent(this.route.snapshot.paramMap.get('slug') ?? 'kategoria') },
  );
  protected readonly products = computed(() => this.content().products ?? []);

  protected productImage(product: ProductSummary): ProductImage {
    return product.image || { src: 'assets/products/hay.png', alt: product.name };
  }
}
