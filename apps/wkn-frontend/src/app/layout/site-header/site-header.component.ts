import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs';

import { CartDialogService } from '../../core/cart-dialog.service';
import { APP_VARIANT } from '../../core/app-variant';
import { CartStore } from '../../core/cart.store';
import { ProductFavoritesStore } from '../../core/product-favorites.store';
import { ProductFavoritesDialogComponent } from '../../shared/product-favorites-dialog/product-favorites-dialog.component';
import { ContentApiService } from '../../core/content-api.service';
import { CommerceApiService } from '../../core/commerce-api.service';
import { NavLink } from '../../core/cms-content';
import { fallbackNavigation } from '../../core/cms-fallback.data';
import { LanguageStore } from '../../core/language.store';
import { NavigationTreeComponent } from '../navigation-tree/navigation-tree.component';
import { ShellTextService } from '../shell-text.service';
import { AuthStore } from '../../core/auth.store';
import { AccountDialogComponent, AccountDialogData } from '../../features/account/account/account-dialog.component';

@Component({
  selector: 'app-site-header',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    MatMenuModule,
    MatToolbarModule,
    NavigationTreeComponent,
    RouterLink,
    RouterLinkActive,
  ],
  templateUrl: './site-header.component.html',
  styleUrl: './site-header.component.css',
})
export class SiteHeaderComponent {
  protected readonly variant = inject(APP_VARIANT);
  private readonly document = inject(DOCUMENT);
  private readonly contentApi = inject(ContentApiService);
  private readonly commerceApi = inject(CommerceApiService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  protected readonly cart = inject(CartStore);
  protected readonly cartDialog = inject(CartDialogService);
  protected readonly favorites = inject(ProductFavoritesStore);
  protected readonly language = inject(LanguageStore);
  protected readonly auth = inject(AuthStore);
  protected readonly text = inject(ShellTextService).text;

  protected readonly mobileMenuOpen = signal(false);
  protected readonly desktopPanelMode = signal<'menu' | 'search' | null>(null);
  protected readonly activeDesktopMenuPath = signal<string | null>(null);
  protected readonly desktopPanelCollapsed = signal(false);
  protected readonly searchQuery = signal('');
  protected readonly searchResults = toSignal(toObservable(this.searchQuery).pipe(
    debounceTime(180),
    distinctUntilChanged(),
    switchMap((query) => this.commerceApi.searchProducts(query)),
  ), { initialValue: [] });
  protected readonly navigation = toSignal(this.contentApi.getNavigation(), { initialValue: fallbackNavigation });
  protected readonly contentNavLinks = computed(() => this.navigation().main);
  protected readonly mainNavLinks = computed(() => [
    { label: this.text().search, path: '__search', icon: 'search' },
    ...this.contentNavLinks(),
  ]);
  protected readonly activeDesktopMenu = computed(() =>
    this.contentNavLinks().find((link) => link.path === this.activeDesktopMenuPath()),
  );
  protected readonly accountLink = computed(() => this.navigation().utility.find((link) => link.path === '/konto'));
  protected readonly activeLanguage = computed(() =>
    this.language.languages.find((entry) => entry.code === this.language.activeLanguage()) ?? this.language.languages[0],
  );

  constructor() {
    effect(() => {
      this.document.body.classList.toggle('mobile-menu-is-open', this.mobileMenuOpen());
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

  protected openFavorites(): void {
    this.dialog.open(ProductFavoritesDialogComponent, { panelClass: 'app-dialog-panel', autoFocus: false });
  }

  protected openAccountDialog(mode: AccountDialogData['mode']): void {
    this.dialog.open<AccountDialogComponent, AccountDialogData>(AccountDialogComponent, {
      data: { mode }, width: 'min(42rem, calc(100vw - 2rem))', maxWidth: 'calc(100vw - 2rem)', panelClass: 'app-dialog-panel',
    });
  }

  protected updateSearchQuery(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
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
}
