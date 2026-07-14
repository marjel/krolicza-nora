import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, catchError, of } from 'rxjs';

import { CategoryContent, CategoryNode, CheckoutContent, ProductDetail, ProductSummary } from './cms-content';
import { fallbackCategoryContent, fallbackCheckoutContent, fallbackProductDetail, shopCategories } from './cms-fallback.data';
import { LanguageStore } from './language.store';

export const COMMERCE_API_BASE_URL = new InjectionToken<string>('COMMERCE_API_BASE_URL', {
  factory: () => '/api/commerce',
});

@Injectable({ providedIn: 'root' })
export class CommerceApiService {
  private readonly http = inject(HttpClient);
  private readonly language = inject(LanguageStore);
  private readonly baseUrl = inject(COMMERCE_API_BASE_URL);

  getCategories(): Observable<CategoryNode[]> {
    return this.getWithFallback('categories', shopCategories);
  }

  getCategory(slug: string): Observable<CategoryContent> {
    return this.getWithFallback(`categories/${slug}`, fallbackCategoryContent(slug));
  }

  getProduct(id: string): Observable<ProductDetail> {
    return this.getWithFallback(`products/${id}`, fallbackProductDetail(id));
  }

  searchProducts(query: string): Observable<ProductSummary[]> {
    const normalized = query.trim();
    if (normalized.length < 2) return of([]);
    return this.http.get<ProductSummary[]>(`${this.baseUrl}/search/products`, {
      params: { q: normalized, lang: this.language.activeLanguage(), revision: String(Date.now()) },
    }).pipe(catchError(() => of([])));
  }

  getCheckout(): Observable<CheckoutContent> {
    return this.getWithFallback('checkout', fallbackCheckoutContent);
  }

  private getWithFallback<T>(path: string, fallback: T): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}/${path}`, {
      params: {
        lang: this.language.activeLanguage(),
        revision: String(Date.now()),
      },
    }).pipe(catchError(() => of(fallback)));
  }
}
