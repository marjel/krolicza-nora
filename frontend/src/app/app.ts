import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTreeModule } from '@angular/material/tree';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { CartStore } from './core/cart.store';
import { NavLink } from './core/cms-content';
import { ContentApiService } from './core/content-api.service';
import { LanguageStore } from './core/language.store';
import { fallbackNavigation } from './core/cms-fallback.data';
import { UiPreferencesStore } from './core/ui-preferences.store';

@Component({
  selector: 'app-root',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, MatToolbarModule, MatTreeModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly contentApi = inject(ContentApiService);
  protected readonly cart = inject(CartStore);
  protected readonly language = inject(LanguageStore);
  protected readonly ui = inject(UiPreferencesStore);
  protected readonly mobileMenuOpen = signal(false);
  protected readonly accessibilityPanelOpen = signal(false);
  protected readonly activeDesktopMenuPath = signal<string | null>(null);
  protected readonly navigation = toSignal(this.contentApi.getNavigation(), { initialValue: fallbackNavigation });
  protected readonly mainNavLinks = computed(() => this.navigation().main);
  protected readonly accountLink = computed(() => this.navigation().utility.find((link) => link.path === '/konto'));
  protected readonly accessibilityLink = computed(() => this.navigation().utility.find((link) => link.path === '/dostepnosc'));
  protected readonly activeLanguage = computed(() =>
    this.language.languages.find((entry) => entry.code === this.language.activeLanguage()) ?? this.language.languages[0],
  );
  protected readonly shellText = computed(() => {
    const english = this.language.activeLanguage() === 'en';

    return {
      accessibility: english ? 'Accessibility' : 'Dostępność',
      cart: english ? 'Cart' : 'Koszyk',
      close: english ? 'Close' : 'Zamknij',
      credits: 'designed and developed by KróliczaNora',
      footerDescription: english
        ? 'Shop, foundation and animal welfare knowledge in one ecosystem.'
        : 'Sklep, fundacja i wiedza o dobrostanie zwierząt w jednym ekosystemie.',
      footerLabel: english ? 'Footer' : 'Stopka',
      headerLabel: english ? 'Site header' : 'Nagłówek serwisu',
      language: english ? 'Language' : 'Wersja językowa',
      mainMenu: english ? 'Main menu' : 'Główne menu',
      mobileMenu: english ? 'Mobile menu' : 'Menu mobilne',
      quickActions: english ? 'Quick actions' : 'Szybkie akcje',
      reducedMotion: english ? 'Reduced motion' : 'Ograniczenie animacji',
      shopAria: english ? 'In The Rabbit Burrow - shop' : 'W Króliczej Norze - sklep',
      skip: english ? 'Skip to content' : 'Przejdź do treści',
      textSize: english ? 'Larger text' : 'Większy tekst',
      theme: english ? 'Color theme' : 'Motyw kolorystyczny',
      toggleCategory: english ? 'Toggle category' : 'Przełącz kategorię',
      toggleMenu: english ? 'Toggle menu' : 'Przełącz menu',
      on: english ? 'on' : 'włączony',
      off: english ? 'off' : 'wyłączony',
    };
  });

  protected readonly childrenAccessor = (node: NavLink) => node.children ?? [];
  protected readonly hasChild = (_: number, node: NavLink) => Boolean(node.children?.length);

  protected closeDesktopMenu(): void {
    this.activeDesktopMenuPath.set(null);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected toggleAccessibilityPanel(): void {
    this.accessibilityPanelOpen.update((isOpen) => !isOpen);
  }

  protected toggleDesktopMenu(path: string): void {
    this.activeDesktopMenuPath.update((activePath) => (activePath === path ? null : path));
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((isOpen) => !isOpen);
  }
}
