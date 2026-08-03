import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, catchError, of } from 'rxjs';

import { CategoryContent, CategoryNode, CheckoutContent, ProductDetail, ProductSummary } from './cms-content';
import { fallbackCategoryContent, fallbackCheckoutContent, fallbackProductDetail, shopCategories } from './cms-fallback.data';
import { LanguageStore } from './language.store';
import { AuthStore } from './auth.store';

export const COMMERCE_API_BASE_URL = new InjectionToken<string>('COMMERCE_API_BASE_URL', {
  factory: () => '/api/commerce',
});

@Injectable({ providedIn: 'root' })
export class CommerceApiService {
  private readonly http = inject(HttpClient);
  private readonly language = inject(LanguageStore);
  private readonly baseUrl = inject(COMMERCE_API_BASE_URL);
  private readonly auth = inject(AuthStore);

  getCategories(): Observable<CategoryNode[]> {
    return this.getWithFallback('categories', shopCategories);
  }

  getCategory(slug: string): Observable<CategoryContent> {
    return this.getWithFallback(`categories/${slug}`, fallbackCategoryContent(slug));
  }

  getProduct(id: string): Observable<ProductDetail> {
    return this.http.get<ProductDetail>(`${this.baseUrl}/products/${id}`, {
      params: {
        lang: this.language.activeLanguage(),
        userId: this.auth.user()?.id ?? '',
        revision: String(Date.now()),
      },
    }).pipe(catchError(() => of(fallbackProductDetail(id))));
  }

  addProductComment(id: string, body: string, parentId: number | null = null) {
    return this.http.post(`${this.baseUrl}/products/${id}/comments`, { body, parentId }, { headers: this.authHeaders() });
  }

  rateProduct(id: string, value: number) {
    return this.http.put(`${this.baseUrl}/products/${id}/rating`, { value }, { headers: this.authHeaders() });
  }

  voteProductComment(commentId: number, value: 1 | -1) {
    return this.http.put(`${this.baseUrl}/comments/${commentId}/vote`, { value }, { headers: this.authHeaders() });
  }

  deleteProductComment(commentId: number) {
    return this.http.delete(`${this.baseUrl}/comments/${commentId}`, { headers: this.authHeaders() });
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

  createOrder(order: unknown) {
    return this.http.post<{ id: number; orderNumber: string; totalCents: number; paymentRequired: boolean; emailSent: boolean; status: string }>(`${this.baseUrl}/orders`, order, { headers: this.authHeaders() });
  }

  private authHeaders(): HttpHeaders {
    const token = this.auth.user()?.token;
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
