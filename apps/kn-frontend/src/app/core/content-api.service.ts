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
import { APP_VARIANT } from './app-variant';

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

  getBlog(): Observable<BlogContent> {
    return this.getWithFallback<BlogContent>('blog', { eyebrow: 'Blog', title: 'Artykuły', body: '', sections: [], articles: [] });
  }

  getArticle(slug: string): Observable<BlogArticleContent> {
    return this.http.get<BlogArticleContent>(`${this.baseUrl}/blog/articles/${slug}`, {
      params: {
        lang: this.language.activeLanguage(),
        username: this.authIdentifier(),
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
      regions: this.fallbackRegions(),
      listings: this.fallbackAdoptionListings(),
    });
  }

  getOrganizations(): Observable<AnimalOrganization[]> {
    return this.getWithFallback<AnimalOrganization[]>('organizations', this.fallbackOrganizations());
  }

  getAdoption(slug: string): Observable<AdoptionListing> {
    const listings = this.fallbackAdoptionListings();

    return this.getWithFallback<AdoptionListing>(`adoptions/${slug}`, listings.find((listing) => listing.slug === slug) ?? listings[0]);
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
    const withDefaults = (path: string, label: string, icon: string): NavLink => ({
      ...(fromAny(path) ?? {}),
      label,
      path,
      icon,
    });

    const search = fromAny('__search') ?? { label: 'Szukaj', path: '__search', icon: 'search' };
    const foundation = {
      ...withDefaults('/fundacja', 'Fundacja', 'volunteer_activism'),
      children: [
        withDefaults('/fundacja/cel', 'Cel', 'flag'),
        withDefaults('/fundacja/statut', 'Statut', 'gavel'),
        withDefaults('/fundacja/dane', 'Dane', 'info'),
      ],
    };
    const home = {
      ...withDefaults('/', 'Królicza Nora', 'home'),
      children: [
        withDefaults('/misja', 'Misja', 'eco'),
        foundation,
        withDefaults('/media-spolecznosciowe', 'Media Społecznościowe', 'share'),
        withDefaults('/kontakt', 'Kontakt', 'mail'),
      ],
    };
    const blogArticles = this.mergeBlogArticleLinks(
      this.collectLinks(source, (link) => link.path.startsWith('/blog/') && link.path !== '/blog'),
      articles,
    );
    const blog = {
      ...withDefaults('/blog', 'Blog', 'article'),
      children: blogArticles.length ? blogArticles : undefined,
    };
    const adoptions = {
      ...withDefaults('/adopcje', 'Adopcje/Pomoc', 'favorite'),
      label: 'Adopcje/Pomoc',
      children: [
        withDefaults('/adopcje/kroliczki', 'Króliczki do adopcji', 'pets'),
        withDefaults('/adopcje/mapa', 'Wyszukiwarka na mapie', 'map'),
        withDefaults('/adopcje/kreator-opiekuna', 'Rejestracja opiekuna', 'person_add'),
      ],
    };

    return [search, home, blog, adoptions];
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
      { slug: 'fundacja-kroliczej-nory', name: 'Fundacja Kr?liczej Nory im. Maczka', type: 'foundation', acceptsRabbits: true, phone: '+48 787 569 833', email: 'kroliczanora.poznan@gmail.com', website: 'https://www.facebook.com/kroliczanora', street: 'Bli?ni?t', buildingNo: '14d/9', postalCode: '61-244', city: 'Pozna?', region: 'wielkopolskie', country: 'Polska' },
      { slug: 'dom-tymczasowy-nori', name: 'Dom tymczasowy Nori', type: 'foster-home', acceptsRabbits: true, phone: '+48 600 000 111', city: 'Wroc?aw', region: 'dolnoslaskie', country: 'Polska' },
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
    const names = [
      ['Pola', 'Tola'], ['Maczek'], ['Luna'], ['Figa', 'Mika'], ['Bruno'],
      ['Klara'], ['Tofik'], ['Nela', 'Nuta'], ['Bazyli'], ['Szelka'],
      ['Hugo'], ['Malina'], ['R\u00f3\u017ca', 'Ruta'], ['Pixel'], ['Mela'],
      ['Fenek'], ['Karmel'], ['\u0141atka'], ['Nori', 'Nana'], ['Gucio'],
    ];
    const regions = ['wielkopolskie', 'mazowieckie', 'malopolskie', 'dolnoslaskie', 'pomorskie'];
    const locations = ['Pozna\u0144', 'Warszawa', 'Krak\u00f3w', 'Wroc\u0142aw', 'Gda\u0144sk'];
    const images = [
      this.placeholderImage('rabbit-1'),
      this.placeholderImage('rabbit-2'),
      this.placeholderImage('rabbit-3'),
      this.placeholderImage('rabbit-4'),
    ];

    return names.map((rabbitNames, index) => ({
      slug: `adopcja-${index + 1}-${rabbitNames.join('-').toLowerCase()}`,
      title: `${rabbitNames.join(' i ')} szuka${rabbitNames.length > 1 ? 'j\u0105' : ''} domu`,
      names: rabbitNames,
      organization: index % 3 === 0 ? 'Fundacja Kr\u00f3liczej Nory im. Maczka' : 'Dom tymczasowy Kr\u00f3liczej Nory',
      location: `${locations[index % locations.length]}, ${regions[index % regions.length]}`,
      regionSlug: regions[index % regions.length],
      contactEmail: 'kroliczanora.poznan@gmail.com',
      contactPhone: '+48 787 569 833',
      updatedAt: new Date(Date.now() - index * 86400000).toISOString(),
      rabbits: rabbitNames.map((name, rabbitIndex) => ({
        name,
        birthDate: `${2018 + (index % 6)}-${String((index % 12) + 1).padStart(2, '0')}-15`,
        sex: rabbitIndex % 2 === 0 ? 'female' as const : 'male' as const,
        isVaccinated: index % 2 === 0,
        isCastrated: index % 3 !== 0,
        hasDiseases: index % 5 === 0,
        diseases: index % 5 === 0 ? [{ slug: 'kontrola-stomatologiczna', label: 'Kontrola stomatologiczna', description: 'wymaga okresowych kontroli z\u0119b\u00f3w' }] : [],
        homeTypes: index % 4 === 0 ? ['temporary', 'permanent'] : index % 2 === 0 ? ['permanent'] : ['temporary'],
        description: `<p>${name} czeka na spokojny, \u015bwiadomy dom bez klatki, z przestrzeni\u0105 do ruchu i opiek\u0105 weterynaryjn\u0105.</p>`,
        images: [
          { src: images[(index + rabbitIndex) % images.length], alt: `${name} do adopcji` },
          { src: images[(index + rabbitIndex + 1) % images.length], alt: `${name} w domu tymczasowym` },
        ],
      })),
    }));
  }
}
