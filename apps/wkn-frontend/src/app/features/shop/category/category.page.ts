import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';

import { CartStore } from '../../../core/cart.store';
import { CategoryNode, ProductSummary } from '../../../core/cms-content';
import { fallbackCategoryContent, fallbackShopContent } from '../../../core/cms-fallback.data';
import { ContentApiService } from '../../../core/content-api.service';
import { PricePipe } from '../../../core/price.pipe';
import { ProductFavoritesStore } from '../../../core/product-favorites.store';
import { ProductCategoryFilterTreeComponent } from '../../../shared/product-category-filter-tree/product-category-filter-tree.component';
import { ProductMediaSlideshowComponent } from '../../../shared/product-media-slideshow/product-media-slideshow.component';
import { ProductRatingComponent } from '../../../shared/product-rating/product-rating.component';
import { SurfaceCardComponent } from '@krolicza-nora/ui';

@Component({
  selector: 'app-category-page',
  imports: [MatButtonModule, MatCheckboxModule, MatIconModule, PricePipe, ProductCategoryFilterTreeComponent, ProductMediaSlideshowComponent, ProductRatingComponent, RouterLink, SurfaceCardComponent],
  templateUrl: './category.page.html',
})
export class CategoryPage {
  private readonly route = inject(ActivatedRoute);
  private readonly contentApi = inject(ContentApiService);
  protected readonly cart = inject(CartStore);
  protected readonly favorites = inject(ProductFavoritesStore);
  protected readonly selectedCategorySlugs = signal<Set<string> | null>(null);
  protected readonly activeFilters = signal(new Set<string>());
  protected readonly currentSlug = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('slug') ?? 'kategoria')),
    { initialValue: this.route.snapshot.paramMap.get('slug') ?? 'kategoria' },
  );
  protected readonly content = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('slug') ?? 'kategoria'), switchMap((slug) => this.contentApi.getCategory(slug))),
    { initialValue: fallbackCategoryContent(this.route.snapshot.paramMap.get('slug') ?? 'kategoria') },
  );
  protected readonly shop = toSignal(this.contentApi.getShop(), { initialValue: fallbackShopContent });
  protected readonly categoryFilterNodes = computed(() => {
    const category = this.findCategory(this.shop().categories, this.currentSlug());
    return category?.children?.length ? category.children : category ? [category] : [];
  });
  protected readonly products = computed(() => {
    const products = this.content().products ?? [];
    const selectedSlugs = this.selectedCategorySlugs();
    const activeFilters = this.activeFilters();

    return products.filter((product) => {
      const matchesCategory = selectedSlugs === null || selectedSlugs.has(product.categorySlug);
      const matchesAvailability = !activeFilters.has('available') || product.availableImmediately;
      const matchesRecommended = !activeFilters.has('recommended') || (product.tags ?? []).includes('polecane-dla-krolikow');
      const matchesFoundation = !activeFilters.has('foundation') || product.supportsFoundation;
      return matchesCategory && matchesAvailability && matchesRecommended && matchesFoundation;
    });
  });

  constructor() {
    effect(() => {
      this.currentSlug();
      this.selectedCategorySlugs.set(null);
      this.activeFilters.set(new Set());
    });
  }

  protected filterKey(index: number): string {
    return ['available', 'recommended', 'foundation'][index] ?? `filter-${index}`;
  }

  protected isFilterActive(index: number): boolean {
    return this.activeFilters().has(this.filterKey(index));
  }

  protected updateFilter(index: number, checked: boolean): void {
    const next = new Set(this.activeFilters());
    const key = this.filterKey(index);
    checked ? next.add(key) : next.delete(key);
    this.activeFilters.set(next);
  }

  protected updateCategorySelection(slugs: string[]): void {
    this.selectedCategorySlugs.set(new Set(slugs));
  }

  protected toggleFavorite(product: ProductSummary): void {
    this.favorites.toggle(product.id);
  }

  protected isAvailable(product: ProductSummary): boolean {
    return product.availability === 'AVAILABLE';
  }

  private findCategory(nodes: CategoryNode[], slug: string): CategoryNode | undefined {
    for (const node of nodes) {
      if (node.slug === slug) {
        return node;
      }

      const nested = node.children ? this.findCategory(node.children, slug) : undefined;
      if (nested) {
        return nested;
      }
    }

    return undefined;
  }
}
