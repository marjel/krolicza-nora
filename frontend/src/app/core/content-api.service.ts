import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, catchError, of } from 'rxjs';

import { CategoryContent, CheckoutContent, HomeContent, NavigationContent, ProductDetail, ShopContent } from './cms-content';
import {
  fallbackCategoryContent,
  fallbackCheckoutContent,
  fallbackHomeContent,
  fallbackNavigation,
  fallbackProductDetail,
  fallbackShopContent,
} from './cms-fallback.data';
import { LanguageStore } from './language.store';

export const CMS_API_BASE_URL = new InjectionToken<string>('CMS_API_BASE_URL', {
  factory: () => 'http://localhost:3000/api/cms',
});

@Injectable({ providedIn: 'root' })
export class ContentApiService {
  private readonly http = inject(HttpClient);
  private readonly language = inject(LanguageStore);
  private readonly baseUrl = inject(CMS_API_BASE_URL);

  getNavigation(): Observable<NavigationContent> {
    return this.getWithFallback<NavigationContent>('navigation', fallbackNavigation);
  }

  getHome(): Observable<HomeContent> {
    return this.getWithFallback<HomeContent>('pages/home', fallbackHomeContent);
  }

  getShop(): Observable<ShopContent> {
    return this.getWithFallback<ShopContent>('shop', fallbackShopContent);
  }

  getCategory(slug: string): Observable<CategoryContent> {
    return this.getWithFallback<CategoryContent>(`shop/categories/${slug}`, fallbackCategoryContent(slug));
  }

  getProduct(id: string): Observable<ProductDetail> {
    return this.getWithFallback<ProductDetail>(`shop/products/${id}`, fallbackProductDetail(id));
  }

  getCheckout(): Observable<CheckoutContent> {
    return this.getWithFallback<CheckoutContent>('checkout', fallbackCheckoutContent);
  }

  private getWithFallback<T>(path: string, fallback: T): Observable<T> {
    return this.http
      .get<T>(`${this.baseUrl}/${path}`, { params: { lang: this.language.activeLanguage() } })
      .pipe(catchError(() => of(fallback)));
  }
}
