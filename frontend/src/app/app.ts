import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { CartStore } from './core/cart.store';
import { LanguageStore } from './core/language.store';
import { mainNavLinks, utilityLinks } from './core/navigation';
import { UiPreferencesStore } from './core/ui-preferences.store';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly cart = inject(CartStore);
  protected readonly language = inject(LanguageStore);
  protected readonly ui = inject(UiPreferencesStore);
  protected readonly mainNavLinks = mainNavLinks;
  protected readonly utilityLinks = utilityLinks;
}
