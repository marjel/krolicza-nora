import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { tap } from 'rxjs';

import { AdoptionFavoritesStore } from '../../core/adoption-favorites.store';
import { ContentApiService } from '../../core/content-api.service';
import { NavLink } from '../../core/cms-content';
import { fallbackNavigation } from '../../core/cms-fallback.data';
import { LanguageStore } from '../../core/language.store';
import { NavigationTreeComponent } from '../navigation-tree/navigation-tree.component';
import { ShellTextService } from '../shell-text.service';
import { ContentTagsComponent } from '@krolicza-nora/ui';
import { AdoptionFavoritesDialogComponent } from '../../features/adoptions/adoption-favorites/adoption-favorites-dialog.component';
import { AccountDialogComponent, AccountDialogData } from '../../features/account/account/account-dialog.component';
import { AuthStore } from '../../core/auth.store';
import { AdminApiService } from '../../features/admin/admin/admin-api.service';
import { CmsRefreshService } from '../../core/cms-refresh.service';
import { NotificationService } from '../../core/notification.service';

interface SearchResult {
  title: string;
  type: 'article' | 'page';
  path: string;
  excerpt: string;
}

@Component({
  selector: 'app-site-header',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    MatMenuModule,
    MatToolbarModule,
    ContentTagsComponent,
    NavigationTreeComponent,
    RouterLink,
    RouterLinkActive,
  ],
  templateUrl: './site-header.component.html',
  styleUrl: './site-header.component.css',
})
export class SiteHeaderComponent {
  private readonly document = inject(DOCUMENT);
  private readonly contentApi = inject(ContentApiService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  protected readonly auth = inject(AuthStore);
  protected readonly language = inject(LanguageStore);
  protected readonly text = inject(ShellTextService).text;
  protected readonly favorites = inject(AdoptionFavoritesStore);
  private readonly adminApi = inject(AdminApiService);
  private readonly cmsRefresh = inject(CmsRefreshService);
  private readonly notifications = inject(NotificationService);

  protected readonly mobileMenuOpen = signal(false);
  protected readonly desktopPanelMode = signal<'menu' | 'search' | null>(null);
  protected readonly activeDesktopMenuPath = signal<string | null>(null);
  protected readonly desktopPanelCollapsed = signal(false);
  protected readonly searchQuery = signal('');
  protected readonly submittedSearchQuery = signal('');
  protected readonly panelSelectedTags = signal<string[]>([]);
  private readonly adoptionsLoaded = signal(false);
  protected readonly navigation = toSignal(this.contentApi.getNavigation(), { initialValue: fallbackNavigation });
  protected readonly blogContent = toSignal(this.contentApi.getBlog(), { initialValue: { eyebrow: 'Blog', title: 'Blog', body: '', sections: [], articles: [] } });
  private readonly adoptionsContent = toSignal(
    this.contentApi.getAdoptions().pipe(tap(() => this.adoptionsLoaded.set(true))),
    { initialValue: { eyebrow: 'Adopcje', title: 'Adopcje', body: '', regions: [], listings: [] } },
  );
  protected readonly contentNavLinks = computed(() => this.navigation().main);
  protected readonly panelTags = computed(() => {
    if (this.activeDesktopMenu()?.path !== '/blog') {
      return [];
    }

    const tags = new Map<string, { slug: string; label: string; group?: string | null }>();
    for (const tag of this.blogContent().tags ?? []) {
      tags.set(tag.slug, tag);
    }
    for (const article of this.blogContent().articles) {
      for (const tag of article.tags ?? []) {
        tags.set(tag.slug, tag);
      }
    }

    return [...tags.values()].sort((first, second) => first.label.localeCompare(second.label));
  });
  protected readonly mainNavLinks = computed(() => this.contentNavLinks());
  protected readonly activeDesktopMenu = computed(() =>
    this.contentNavLinks().find((link) => link.path === this.activeDesktopMenuPath()),
  );
  protected readonly panelBlogArticleLinks = computed(() => {
    const selected = this.panelSelectedTags();
    const allTagsSelected = selected.length === this.panelTags().length;
    const articles = !selected.length || allTagsSelected
      ? this.blogContent().articles
      : this.blogContent().articles.filter((article) =>
          article.tags?.some((tag) => selected.includes(tag.slug)),
        );

    return articles.map((article) => ({
      label: article.title || article.slug,
      path: '/blog/' + article.slug,
      icon: 'article',
    }));
  });
  protected readonly activeDesktopMenuChildren = computed(() =>
    this.activeDesktopMenu()?.path === '/blog'
      ? this.panelBlogArticleLinks()
      : this.activeDesktopMenu()?.children ?? [],
  );
  protected readonly activeDesktopMenuChildrenKey = computed(() =>
    this.activeDesktopMenuChildren().map((link) => link.path).join('|'),
  );
  protected readonly accountLink = computed(() => this.navigation().utility.find((link) => link.path === '/konto'));
  protected readonly activeLanguage = computed(() =>
    this.language.languages.find((entry) => entry.code === this.language.activeLanguage()) ?? this.language.languages[0],
  );
  protected readonly searchResults = computed(() => {
    const query = this.normalizeSearchText(this.submittedSearchQuery());

    if (!query) {
      return [];
    }

    const results = new Map<string, SearchResult>();
    for (const link of this.searchableNavigationLinks()) {
      const haystack = this.normalizeSearchText([link.label, link.path].join(' '));
      if (haystack.includes(query)) {
        results.set(link.path, {
          title: link.label,
          type: link.path.startsWith('/blog/') ? 'article' : 'page',
          path: link.path,
          excerpt: link.path,
        });
      }
    }

    for (const article of this.blogContent().articles) {
      const path = '/blog/' + article.slug;
      const haystack = this.normalizeSearchText([
        article.title,
        article.eyebrow,
        article.excerpt,
        article.author,
        ...(article.tags ?? []).flatMap((tag) => [tag.label, tag.slug]),
      ].filter(Boolean).join(' '));

      if (haystack.includes(query)) {
        results.set(path, {
          title: article.title || article.slug,
          type: 'article',
          path,
          excerpt: this.stripHtml(article.excerpt || article.eyebrow || path),
        });
      }
    }

    return [...results.values()].slice(0, 12);
  });

  constructor() {
    effect(() => {
      this.document.body.classList.toggle('mobile-menu-is-open', this.mobileMenuOpen());
    });
    effect(() => {
      if (!this.adoptionsLoaded()) {
        return;
      }

      this.favorites.syncAvailableSlugs(this.adoptionsContent().listings.map((listing) => listing.slug));
    });
  }

  protected openFavorites(): void {
    this.dialog.open(AdoptionFavoritesDialogComponent, {
      panelClass: 'app-dialog-panel',
      autoFocus: false,
    });
  }

  protected openAccountDialog(mode: AccountDialogData['mode']): void {
    this.dialog.open<AccountDialogComponent, AccountDialogData>(AccountDialogComponent, {
      data: { mode },
      width: 'min(42rem, calc(100vw - 2rem))',
      maxWidth: 'calc(100vw - 2rem)',
      maxHeight: 'none',
      panelClass: 'app-dialog-panel',
    });
  }

  protected closeDesktopMenu(): void {
    this.activeDesktopMenuPath.set(null);
    this.desktopPanelMode.set(null);
    this.desktopPanelCollapsed.set(false);
  }

  protected collapseDesktopPanel(): void {
    if (this.desktopPanelMode()) {
      this.desktopPanelCollapsed.set(true);
    }
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected toggleDesktopMenu(path: string): void {
    if (this.activeDesktopMenuPath() === path && this.desktopPanelMode() === 'menu' && !this.desktopPanelCollapsed()) {
      this.desktopPanelCollapsed.set(true);
      return;
    }

    this.activeDesktopMenuPath.set(path);
    this.desktopPanelMode.set('menu');
    this.desktopPanelCollapsed.set(false);
  }

  protected openDesktopMenuRoot(link: NavLink): void {
    this.toggleDesktopMenu(link.path);
    void this.router.navigate([this.routePath(link.path)], { fragment: this.routeFragment(link.path) ?? undefined });
  }

  protected toggleDesktopPanel(): void {
    this.desktopPanelCollapsed.update((isCollapsed) => !isCollapsed);
  }

  protected toggleSearchPanel(): void {
    const isOpenSearch = this.desktopPanelMode() === 'search' && !this.desktopPanelCollapsed();
    this.mobileMenuOpen.set(false);
    this.activeDesktopMenuPath.set(null);
    this.desktopPanelMode.set('search');
    this.desktopPanelCollapsed.set(isOpenSearch);
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((isOpen) => !isOpen);
  }

  protected updateSearchQuery(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  protected submitSearch(event: Event): void {
    event.preventDefault();
    this.submittedSearchQuery.set(this.searchQuery().trim());
  }

  protected routePath(path: string): string {
    return path.split('#')[0] || '/';
  }

  protected routeFragment(path: string): string | undefined {
    return path.includes('#') ? path.split('#')[1] : undefined;
  }

  protected isNavActive(link: NavLink): boolean {
    if (this.desktopPanelMode() === 'search' && !this.desktopPanelCollapsed()) {
      return link.path === '__search';
    }

    if (this.desktopPanelMode() === 'menu' && !this.desktopPanelCollapsed() && this.activeDesktopMenuPath()) {
      return link.path === this.activeDesktopMenuPath();
    }

    return this.isRouteActive(link.path) || Boolean(link.children?.some((child) => this.isNavRouteActive(child)));
  }

  protected handleTreeAction(path: string): void {
    if (path === '__search') {
      this.toggleSearchPanel();
    }
  }

  protected renameTreeItem(event: { path: string; label: string }): void {
    this.adminApi.updateMenuItemLabel(event.path, event.label).subscribe({
      next: () => {
        this.cmsRefresh.notifyContentChanged();
        this.notifications.success('Zaktualizowano nazw\u0119 elementu menu.');
      },
      error: () => this.notifications.error('Nie uda\u0142o si\u0119 zaktualizowa\u0107 nazwy elementu menu.'),
    });
  }

  protected togglePanelTag(slug: string): void {
    const selected = this.panelSelectedTags().includes(slug)
      ? this.panelSelectedTags().filter((selectedSlug) => selectedSlug !== slug)
      : [...this.panelSelectedTags(), slug];

    this.panelSelectedTags.set(selected);
  }

  protected selectAllPanelTags(): void {
    const selected = this.panelTags().map((tag) => tag.slug);
    this.panelSelectedTags.set(selected);
  }

  protected searchResultTypeLabel(result: SearchResult): string {
    return result.type === 'article' ? 'Artykuł' : 'Strona';
  }

  private isRouteActive(path: string): boolean {
    if (path.startsWith('__')) {
      return false;
    }

    const linkPath = this.routePath(path);
    const currentPath = this.router.url.split('?')[0].split('#')[0] || '/';

    if (linkPath === '/') {
      return currentPath === '/';
    }


    return currentPath === linkPath;
  }

  private isNavRouteActive(link: NavLink): boolean {
    return this.isRouteActive(link.path) || Boolean(link.children?.some((child) => this.isNavRouteActive(child)));
  }

  private searchableNavigationLinks(): NavLink[] {
    const flatten = (links: NavLink[]): NavLink[] =>
      links.flatMap((link) => [
        ...(link.path.startsWith('__') ? [] : [link]),
        ...(link.children ? flatten(link.children) : []),
      ]);

    return flatten(this.contentNavLinks());
  }

  private stripHtml(value: string): string {
    return value
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private normalizeSearchText(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ł/g, 'l')
      .replace(/Ł/g, 'l')
      .toLowerCase();
  }
}
