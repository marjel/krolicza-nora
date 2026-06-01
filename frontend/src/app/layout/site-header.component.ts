import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { CartStore } from '../core/cart.store';
import { ContentApiService } from '../core/content-api.service';
import { fallbackNavigation } from '../core/cms-fallback.data';
import { LanguageStore } from '../core/language.store';
import { NavigationTreeComponent } from './navigation-tree.component';
import { ShellTextService } from './shell-text.service';

@Component({
  selector: 'app-site-header',
  imports: [
    MatButtonModule,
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
  private readonly document = inject(DOCUMENT);
  private readonly contentApi = inject(ContentApiService);
  protected readonly cart = inject(CartStore);
  protected readonly language = inject(LanguageStore);
  protected readonly text = inject(ShellTextService).text;

  protected readonly mobileMenuOpen = signal(false);
  protected readonly activeDesktopMenuPath = signal<string | null>(null);
  protected readonly navigation = toSignal(this.contentApi.getNavigation(), { initialValue: fallbackNavigation });
  protected readonly mainNavLinks = computed(() => this.navigation().main);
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
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected toggleDesktopMenu(path: string): void {
    this.activeDesktopMenuPath.update((activePath) => (activePath === path ? null : path));
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((isOpen) => !isOpen);
  }
}
