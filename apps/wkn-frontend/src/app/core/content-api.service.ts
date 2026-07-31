import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';

import { AuthStore } from './auth.store';
import { CommerceApiService } from './commerce-api.service';
import { BlogArticleContent, BlogContent, CategoryContent, CategoryNode, CheckoutContent, CmsPageContent, HomeContent, NavLink, NavigationContent, ProductDetail, ShopContent } from './cms-content';
import {
  fallbackHomeContent,
  fallbackNavigation,
} from './cms-fallback.data';
import { LanguageStore } from './language.store';
import { APP_VARIANT } from './app-variant';

export const CMS_API_BASE_URL = new InjectionToken<string>('CMS_API_BASE_URL', {
  factory: () => '/api/cms',
});

@Injectable({ providedIn: 'root' })
export class ContentApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly commerce = inject(CommerceApiService);
  private readonly language = inject(LanguageStore);
  private readonly baseUrl = inject(CMS_API_BASE_URL);
  private readonly variant = inject(APP_VARIANT);

  getNavigation(): Observable<NavigationContent> {
    const navigation = this.getWithFallback<NavigationContent>('navigation', fallbackNavigation);

    if (this.variant === 'commerce') {
      return forkJoin({
        navigation,
        categories: this.commerce.getCategories(),
      }).pipe(map(({ navigation: source, categories }) => this.normalizeCommerceNavigation(source, categories)));
    }

    return navigation.pipe(map((source) => this.normalizeNavigation(source)));
  }

  getHome(): Observable<HomeContent> {
    return this.getWithFallback<HomeContent>('pages/home', fallbackHomeContent);
  }

  getPage(slug: string): Observable<CmsPageContent> {
    return this.getWithFallback<CmsPageContent>(`pages/${slug}`, { slug, eyebrow: '', title: slug, body: '', sections: [] });
  }

  getShop(): Observable<ShopContent> {
    return forkJoin({
      page: this.getPage('shop'),
      categories: this.commerce.getCategories(),
    }).pipe(map(({ page, categories }) => ({
      eyebrow: page.eyebrow,
      title: page.title,
      body: page.body,
      callout: page.rightBlock ?? null,
      main: page.main,
      rightBlock: page.rightBlock ?? null,
      sections: page.sections,
      categories,
      slideshowEnabled: page.slideshowEnabled,
      slideshowIntervalSeconds: page.slideshowIntervalSeconds,
      recommendedProductsIntervalSeconds: page.recommendedProductsIntervalSeconds,
      slideshow: page.slideshow,
    })));
  }

  getBlog(): Observable<BlogContent> {
    return this.getWithFallback<BlogContent>('blog', { eyebrow: 'Blog', title: 'Artykuły', body: '', sections: [], articles: [] });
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
    return this.commerce.getCategory(slug);
  }

  getProduct(id: string): Observable<ProductDetail> {
    return this.commerce.getProduct(id);
  }

  getCheckout(): Observable<CheckoutContent> {
    return this.commerce.getCheckout();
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

  private normalizeNavigation(navigation: NavigationContent): NavigationContent {
    const foundation = this.findLink(navigation.main, '/fundacja') ?? this.findLink(fallbackNavigation.main, '/fundacja');
    const contact = this.findLink(navigation.main, '/kontakt') ?? this.findLink(fallbackNavigation.main, '/kontakt');
    const adoption = this.findLink(navigation.main, '/adopcje') ?? this.findLink(fallbackNavigation.main, '/adopcje');
    const main = navigation.main.filter((link) => link.path !== '/fundacja' && link.path !== '/kontakt');
    const homeIndex = main.findIndex((link) => link.path === '/');

    if (homeIndex >= 0) {
      const home = main[homeIndex];
      const children = (home.children ?? []).filter((link) => link.path !== '/fundacja' && link.path !== '/kontakt');
      const missionIndex = children.findIndex((link) => link.path === '/misja');

      if (foundation) {
        children.splice(missionIndex >= 0 ? missionIndex + 1 : 0, 0, foundation);
      }
      if (contact) {
        children.push(contact);
      }

      main[homeIndex] = { ...home, children };
    }

    if (adoption && !main.some((link) => link.path === '/adopcje')) {
      const blogIndex = main.findIndex((link) => link.path === '/blog');
      main.splice(blogIndex >= 0 ? blogIndex + 1 : main.length, 0, adoption);
    }

    return { ...navigation, main: main.filter((link) => link.path !== '/sklep'), utility: navigation.utility };
  }

  private normalizeCommerceNavigation(navigation: NavigationContent, categories: CategoryNode[]): NavigationContent {
    const contact = this.findLink(navigation.main, '/kontakt')
      ?? this.findLink(fallbackNavigation.main, '/kontakt')
      ?? { label: 'Kontakt', path: '/kontakt', icon: 'mail' };

    return {
      main: [...this.categoriesToNavLinks(categories), contact],
      utility: navigation.utility.filter((link) => link.path === '/konto' || link.path === '/dostepnosc'),
    };
  }

  private categoriesToNavLinks(categories: CategoryNode[]): NavLink[] {
    return categories.map((category) => ({
      label: category.label,
      path: `/kategoria/${category.slug}`,
      icon: category.status === 'future' ? 'schedule' : 'chevron_right',
      children: category.children ? this.categoriesToNavLinks(category.children) : undefined,
    }));
  }

  private findLink(links: NavLink[], path: string): NavLink | undefined {
    for (const link of links) {
      if (link.path === path) {
        return link;
      }

      const child = link.children ? this.findLink(link.children, path) : undefined;
      if (child) {
        return child;
      }
    }

    return undefined;
  }
}
