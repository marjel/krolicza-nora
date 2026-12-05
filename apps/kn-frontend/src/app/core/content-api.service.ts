import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, catchError, map, of, switchMap } from 'rxjs';

import { AuthStore } from './auth.store';
import { AdoptionListing, AdoptionsContent, AnimalOrganization, BlogArticleContent, BlogArticleSummary, BlogContent, CmsContentTag, CmsPageContent, HomeContent, NavLink, NavigationContent } from './cms-content';
import {
  fallbackHomeContent,
  fallbackNavigation,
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
      switchMap((navigation) => this.getBlog().pipe(
        map((blog) => this.normalizeNavigation(navigation, blog.articles)),
      )),
    );
  }

  getHome(): Observable<HomeContent> {
    return this.getWithFallback<HomeContent>('pages/home', fallbackHomeContent);
  }

  getPage(slug: string): Observable<CmsPageContent> {
    return this.getWithFallback<CmsPageContent>(`pages/${slug}`, { slug, template: 'site', eyebrow: '', title: slug, body: '', sections: [] });
  }

  /** `includeDrafts` lists unpublished articles too; the API honours it only for an admin token. */
  getBlog(includeDrafts = false): Observable<BlogContent> {
    const fallback: BlogContent = { eyebrow: 'Blog', title: 'Artykuły', body: '', sections: [], articles: [] };
    if (!includeDrafts) return this.getWithFallback<BlogContent>('blog', fallback);
    return this.http
      .get<BlogContent>(`${this.baseUrl}/blog`, {
        headers: this.authHeaders(),
        params: { lang: this.language.activeLanguage(), drafts: '1', revision: String(Date.now()) },
      })
      .pipe(catchError(() => of(fallback)));
  }

  getArticle(slug: string): Observable<BlogArticleContent> {
    return this.http.get<BlogArticleContent>(`${this.baseUrl}/blog/articles/${slug}`, {
      headers: this.authHeaders(),
      params: {
        lang: this.language.activeLanguage(),
        revision: String(Date.now()),
      },
    }).pipe(catchError(() => of({
      slug,
      eyebrow: 'Blog',
      title: 'Artykuł niedostępny',
      body: '',
      main: {
        body: '',
        buttons: [],
        image: null,
        imageDescription: null,
        imageAlign: 'top' as const,
        imageSizeMode: 'width' as const,
        imageMaxSize: null,
        buttonsAlign: 'left' as const,
      },
      rightBlock: null,
      updatedAt: null,
      sections: [],
      comments: [],
      rating: { average: 0, count: 0, userValue: null },
    } satisfies BlogArticleContent)));
  }

  getAdoptions(): Observable<AdoptionsContent> {
    return this.getWithFallback<AdoptionsContent>('adoptions', {
      eyebrow: 'Adopcje',
      title: 'Króliczki do adopcji',
      body: 'Profile królików szukających odpowiedzialnych domów.',
      regions: [],
      listings: [],
    });
  }

  getOrganizations(): Observable<AnimalOrganization[]> {
    return this.getWithFallback<AnimalOrganization[]>('organizations', this.fallbackOrganizations());
  }

  getAdoption(slug: string): Observable<AdoptionListing> {
    return this.getWithFallback<AdoptionListing>(`adoptions/${slug}`, {
      slug,
      title: '',
      names: [],
      organization: '',
      contactEmail: '',
      rabbits: [],
      updatedAt: null,
    });
  }

  addArticleComment(slug: string, body: string, parentId: number | null = null) {
    return this.http.post(`${this.baseUrl}/blog/articles/${slug}/comments`, {
      username: this.authIdentifier(),
      body,
      parentId,
    }, { headers: this.authHeaders() });
  }

  rateArticle(slug: string, value: number) {
    return this.http.put(`${this.baseUrl}/blog/articles/${slug}/rating`, {
      username: this.authIdentifier(),
      value,
    }, { headers: this.authHeaders() });
  }

  voteArticleComment(id: number, value: 1 | -1) {
    return this.http.put(`${this.baseUrl}/blog/comments/${id}/vote`, {
      username: this.authIdentifier(),
      value,
    }, { headers: this.authHeaders() });
  }

  deleteArticleComment(id: number) {
    return this.http.request('delete', `${this.baseUrl}/blog/comments/${id}`, {
      body: { username: this.authIdentifier() },
      headers: this.authHeaders(),
    });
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

  private authIdentifier(): string {
    const user = this.auth.user();
    return user?.email || user?.username || '';
  }

  private authHeaders(): HttpHeaders {
    const token = this.auth.user()?.token;
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }

  private normalizeNavigation(navigation: NavigationContent, articles: BlogArticleSummary[] = []): NavigationContent {
    const main = this.normalizeContentNavigation(navigation.main, articles);

    return { ...navigation, main, utility: navigation.utility };
  }

  private normalizeContentNavigation(links: NavLink[], articles: BlogArticleSummary[] = []): NavLink[] {
    const source = [...links];
    const fromAny = (path: string): NavLink | undefined => this.findLink(source, path) ?? this.findLink(fallbackNavigation.main, path);
    const withDefaults = (path: string, label: string, icon: string): NavLink => {
      const existing = fromAny(path);

      return {
        ...(existing ?? {}),
        label: existing?.label ?? label,
        path,
        icon: existing?.icon ?? icon,
      };
    };

    const english = this.language.activeLanguage() === 'en';
    // Sub-items keep the label stored in the CMS menu; pages that are not in the CMS menu yet
    // get the default label in the active language.
    const item = (path: string, pl: string, en: string, icon: string): NavLink => {
      const link = withDefaults(path, pl, icon);
      return english && !fromAny(path) ? { ...link, label: en } : link;
    };
    // Top-level sections are fixed in code and always use these labels.
    const section = (path: string, pl: string, en: string, icon: string, children?: NavLink[]): NavLink => ({
      ...withDefaults(path, pl, icon),
      label: english ? en : pl,
      children,
    });

    // Facts about the foundation: history, legal documents and registry data.
    const foundation = section('/fundacja', 'O fundacji', 'About', 'volunteer_activism', [
      item('/fundacja/historia', 'Historia Króliczej Nory', 'Our story', 'history_edu'),
      item('/fundacja/cel', 'Cel', 'Purpose', 'flag'),
      item('/fundacja/statut', 'Statut', 'Statute', 'gavel'),
      // Registry data sits on the contact page, next to the contact form.
      { ...item('/kontakt', 'Dane i kontakt', 'Details & contact', 'mail'), label: english ? 'Details & contact' : 'Dane i kontakt' },
      item('/media-spolecznosciowe', 'Media społecznościowe', 'Social media', 'share'),
    ]);
    // What the foundation does.
    const activities = section('/dzialania', 'Działania fundacji', 'Our work', 'campaign', [
      { ...item('/petycje', 'Petycje', 'Petitions', 'campaign'), label: english ? 'Petitions' : 'Petycje' },
      item('/dzialania/interwencje', 'Interwencje', 'Interventions', 'health_and_safety'),
    ]);
    const adoptions = section('/adopcje', 'Adopcje', 'Adoptions', 'favorite', [
      withDefaults('/adopcje/kroliczki', 'Króliczki do adopcji', 'pets'),
      withDefaults('/adopcje/kreator-opiekuna', 'Rejestracja opiekuna', 'person_add'),
    ]);
    const volunteering = section('/wolontariat', 'Wolontariat', 'Volunteering', 'diversity_3', [
      item('/wolontariat/jak-zostac-wolontariuszem', 'Jak zostać wolontariuszem', 'How to volunteer', 'how_to_reg'),
    ]);
    // Ways to support the foundation: fundraisers, the charity bazaar group and bank transfers.
    const support = section('/jak-pomoc', 'Jak pomóc', 'How to help', 'handshake', [
      item('/jak-pomoc/bazarek', 'Bazarek na Facebooku', 'Charity bazaar', 'storefront'),
      item('/jak-pomoc/zbiorki', 'Zbiórki', 'Fundraisers', 'savings'),
      item('/jak-pomoc/konto', 'Konto fundacji', 'Bank account', 'account_balance'),
    ]);
    const blogArticles = this.mergeBlogArticleLinks(
      this.collectLinks(source, (link) => link.path.startsWith('/blog/') && link.path !== '/blog'),
      articles,
    );
    const blog = {
      ...withDefaults('/blog', 'Blog', 'article'),
      children: blogArticles.length ? blogArticles : undefined,
    };

    return [foundation, activities, volunteering, blog, support, adoptions];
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

  private collectLinks(links: NavLink[], predicate: (link: NavLink) => boolean): NavLink[] {
    return links.flatMap((link) => [
      ...(predicate(link) ? [{ ...link, children: link.children ? this.collectLinks(link.children, predicate) : undefined }] : []),
      ...(link.children ? this.collectLinks(link.children, predicate) : []),
    ]);
  }

  private mergeBlogArticleLinks(menuArticles: NavLink[], articles: BlogArticleSummary[]): NavLink[] {
    const byPath = new Map<string, NavLink>();

    for (const link of menuArticles) {
      byPath.set(link.path, { ...link, icon: link.icon || 'article' });
    }

    for (const article of articles) {
      const path = '/blog/' + article.slug;
      if (!byPath.has(path)) {
        byPath.set(path, { label: article.title || article.slug, path, icon: 'article' });
      }
    }

    return [...byPath.values()];
  }

  private fallbackBlogTags(): CmsContentTag[] {
    return [
      'kr\u00f3liki', 'zwierz\u0119ta', 'ludzie', 'zdrowie', 'filozofia', 'prawo', 'adopcje',
      'dieta', '\u0142\u0105czenie', 'kastracja', 'hodowle', 'prawa zwierz\u0105t', 'ptaki', 'papugi',
      'kawie domowe', 'szynszyle', 'kr\u00f3lik', 'fundacja', 'maczu\u015b', 'siano', 'filmy',
      'facebook', 'Polska', 'Europa',
    ].map((label) => ({ slug: this.slugifyTag(label), label }));
  }

  private slugifyTag(label: string): string {
    return label
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\u0142/g, 'l')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private placeholderImage(name: string): string {
    return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 500'%3E%3Crect width='800' height='500' fill='%23f6efe5'/%3E%3Ccircle cx='380' cy='250' r='140' fill='%23d7c3aa'/%3E%3Cellipse cx='300' cy='145' rx='42' ry='120' fill='%23bfa489'/%3E%3Cellipse cx='460' cy='145' rx='42' ry='120' fill='%23bfa489'/%3E%3Ccircle cx='330' cy='235' r='12' fill='%23211d18'/%3E%3Ccircle cx='430' cy='235' r='12' fill='%23211d18'/%3E%3Cpath d='M380 255 l-16 18 h32 z' fill='%236b5b4b'/%3E%3Ctext x='400' y='430' text-anchor='middle' font-family='Arial' font-size='32' fill='%23476f43'%3E${name}%3C/text%3E%3C/svg%3E`;
  }

  private fallbackOrganizations(): AnimalOrganization[] {
    return [
      { slug: 'fundacja-kroliczej-nory', name: 'Fundacja Królicza Nora', type: 'foundation', acceptsRabbits: true, phone: '+48 787 569 833', email: 'fundacja@krolicza-nora.com.pl', website: 'https://www.facebook.com/kroliczanora', street: 'Bliźniąt', buildingNo: '14d/9', postalCode: '61-244', city: 'Poznań', region: 'wielkopolskie', country: 'Polska' },
      { slug: 'dom-tymczasowy-nori', name: 'Dom tymczasowy Nori', type: 'foster-home', acceptsRabbits: true, phone: '+48 600 000 111', city: 'Wrocław', region: 'dolnoslaskie', country: 'Polska' },
    ];
  }

  private fallbackRegions() {
    return [
      { slug: 'dolnoslaskie', label: 'Dolnośląskie', position: 10 },
      { slug: 'kujawsko-pomorskie', label: 'Kujawsko-pomorskie', position: 20 },
      { slug: 'lubelskie', label: 'Lubelskie', position: 30 },
      { slug: 'lubuskie', label: 'Lubuskie', position: 40 },
      { slug: 'lodzkie', label: 'Łódzkie', position: 50 },
      { slug: 'malopolskie', label: 'Małopolskie', position: 60 },
      { slug: 'mazowieckie', label: 'Mazowieckie', position: 70 },
      { slug: 'opolskie', label: 'Opolskie', position: 80 },
      { slug: 'podkarpackie', label: 'Podkarpackie', position: 90 },
      { slug: 'podlaskie', label: 'Podlaskie', position: 100 },
      { slug: 'pomorskie', label: 'Pomorskie', position: 110 },
      { slug: 'slaskie', label: 'Śląskie', position: 120 },
      { slug: 'swietokrzyskie', label: 'Świętokrzyskie', position: 130 },
      { slug: 'warminsko-mazurskie', label: 'Warmińsko-mazurskie', position: 140 },
      { slug: 'wielkopolskie', label: 'Wielkopolskie', position: 150 },
      { slug: 'zachodniopomorskie', label: 'Zachodniopomorskie', position: 160 },
    ];
  }

  private fallbackAdoptionListings(): AdoptionListing[] {
    return [];
  }
}
