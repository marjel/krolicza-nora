import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';

import { AuthStore } from './auth.store';
import { BlogArticleContent, BlogContent, CategoryContent, CheckoutContent, CmsPageContent, HomeContent, NavigationContent, ProductDetail, ShopContent } from './cms-content';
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
  factory: () => '/api/cms',
});

@Injectable({ providedIn: 'root' })
export class ContentApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly language = inject(LanguageStore);
  private readonly baseUrl = inject(CMS_API_BASE_URL);

  getNavigation(): Observable<NavigationContent> {
    return this.getWithFallback<NavigationContent>('navigation', fallbackNavigation).pipe(
      map((navigation) => this.ensureAdoptionsNavigation(navigation)),
    );
  }

  getHome(): Observable<HomeContent> {
    return this.getWithFallback<HomeContent>('pages/home', fallbackHomeContent);
  }

  getPage(slug: string): Observable<CmsPageContent> {
    return this.getWithFallback<CmsPageContent>(`pages/${slug}`, { slug, eyebrow: '', title: slug, body: '', sections: [] });
  }

  getShop(): Observable<ShopContent> {
    return this.getWithFallback<ShopContent>('shop', fallbackShopContent);
  }

  getBlog(): Observable<BlogContent> {
    return this.getWithFallback<BlogContent>('blog', { eyebrow: 'Blog', title: 'Artykuły', body: '', articles: [] });
  }

  getArticle(slug: string): Observable<BlogArticleContent> {
    return this.http.get<BlogArticleContent>(`${this.baseUrl}/blog/articles/${slug}`, {
      params: {
        lang: this.language.activeLanguage(),
        username: this.auth.user()?.username ?? '',
        revision: String(Date.now()),
      },
    }).pipe(catchError(() => of({
      slug,
      eyebrow: 'Blog',
      title: 'Artykuł niedostępny',
      body: '',
      updatedAt: null,
      sections: [],
      comments: [],
      rating: { average: 0, count: 0, userValue: null },
    })));
  }

  addArticleComment(slug: string, body: string) {
    return this.http.post(`${this.baseUrl}/blog/articles/${slug}/comments`, {
      username: this.auth.user()?.username ?? '',
      body,
    });
  }

  rateArticle(slug: string, value: number) {
    return this.http.put(`${this.baseUrl}/blog/articles/${slug}/rating`, {
      username: this.auth.user()?.username ?? '',
      value,
    });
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
      .get<T>(`${this.baseUrl}/${path}`, {
        params: {
          lang: this.language.activeLanguage(),
          revision: String(Date.now()),
        },
      })
      .pipe(catchError(() => of(fallback)));
  }

  private ensureAdoptionsNavigation(navigation: NavigationContent): NavigationContent {
    if (navigation.main.some((link) => link.path === '/adopcje')) {
      return navigation;
    }

    const adoptionLink = fallbackNavigation.main.find((link) => link.path === '/adopcje');
    const contactIndex = navigation.main.findIndex((link) => link.path === '/kontakt');
    const main = [...navigation.main];

    if (adoptionLink) {
      main.splice(contactIndex >= 0 ? contactIndex : main.length, 0, adoptionLink);
    }

    return { ...navigation, main };
  }
}
