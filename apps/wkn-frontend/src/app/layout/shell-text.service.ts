import { computed, inject, Injectable } from '@angular/core';

import { LanguageStore } from '../core/language.store';

@Injectable({ providedIn: 'root' })
export class ShellTextService {
  private readonly language = inject(LanguageStore);

  readonly text = computed(() => {
    const english = this.language.activeLanguage() === 'en';

    return {
      accessibility: english ? 'Accessibility' : 'Dostępność',
      account: english ? 'Account' : 'Konto',
      cart: english ? 'Cart' : 'Koszyk',
      addToCart: english ? 'To cart' : 'Do koszyka',
      close: english ? 'Close' : 'Zamknij',
      cookieSettings: english ? 'Cookie settings' : 'Ustawienia cookies',
      credits: '©2026 designed and developed by KróliczaNora',
      footerDescription: english
        ? 'Shop, foundation and animal welfare knowledge in one ecosystem.'
        : 'Sklep, fundacja i wiedza o dobrostanie zwierząt w jednym ekosystemie.',
      footerLabel: english ? 'Footer' : 'Stopka',
      privacy: english ? 'Privacy policy' : 'Polityka prywatności',
      headerLabel: english ? 'Site header' : 'Nagłówek serwisu',
      language: english ? 'Language' : 'Wersja językowa',
      hidePanel: english ? 'Hide' : 'Ukryj',
      mainMenu: english ? 'Main menu' : 'Główne menu',
      mobileMenu: english ? 'Mobile menu' : 'Menu mobilne',
      quickActions: english ? 'Quick actions' : 'Szybkie akcje',
      reducedMotion: english ? 'Reduced motion' : 'Ograniczenie animacji',
      search: english ? 'Search' : 'Szukaj',
      searchHint: english
        ? 'Enter at least two characters to see matching products.'
        : 'Wpisz co najmniej dwa znaki, aby zobaczyć pasujące produkty.',
      searchPanel: english ? 'Product search panel' : 'Panel wyszukiwarki produktów',
      searchPlaceholder: english ? 'Product name, category or tag' : 'Nazwa produktu, kategoria albo tag',
      searchProducts: english ? 'Search products' : 'Wyszukaj produkty',
      showPanel: english ? 'Show' : 'Pokaż',
      shopAria: english ? 'The Rabbit Burrow Shop' : 'Sklep w Króliczej Norze',
      skip: english ? 'Skip to content' : 'Przejdź do treści',
      submenuPanel: english ? 'Subcategory panel' : 'Panel podkategorii',
      textSize: english ? 'Larger text' : 'Większy tekst',
      theme: english ? 'Color theme' : 'Motyw kolorystyczny',
      toggleCategory: english ? 'Toggle category' : 'Przełącz kategorię',
      toggleMenu: english ? 'Toggle menu' : 'Przełącz menu',
      on: english ? 'on' : 'włączony',
      off: english ? 'off' : 'wyłączony',
    };
  });
}
