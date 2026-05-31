import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { CartStore } from './core/cart.store';
import { ContentApiService } from './core/content-api.service';
import { LanguageStore } from './core/language.store';
import { fallbackNavigation } from './core/cms-fallback.data';
import { UiPreferencesStore } from './core/ui-preferences.store';

@Component({
  selector: 'app-root',
  imports: [MatButtonModule, MatIconModule, MatToolbarModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly contentApi = inject(ContentApiService);
  protected readonly cart = inject(CartStore);
  protected readonly language = inject(LanguageStore);
  protected readonly ui = inject(UiPreferencesStore);
  protected readonly mobileMenuOpen = signal(false);
  protected readonly activeDesktopMenuPath = signal<string | null>(null);
  protected readonly navigation = toSignal(this.contentApi.getNavigation(), { initialValue: fallbackNavigation });
  protected readonly mainNavLinks = computed(() => this.navigation().main);
  protected readonly utilityLinks = computed(() => this.navigation().utility);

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
