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
      close: english ? 'Close' : 'Zamknij',
      credits: '©2026 designed and developed by KróliczaNora',
      footerDescription: english
        ? 'Shop, foundation and animal welfare knowledge in one ecosystem.'
        : 'Sklep, fundacja i wiedza o dobrostanie zwierząt w jednym ekosystemie.',
      footerLabel: english ? 'Footer' : 'Stopka',
      privacy: english ? 'Privacy policy' : 'Polityka prywatności',
      privacyContent: english
        ? 'This privacy policy will be completed before the service is launched. It will describe data processing, cookies, user rights and contact details of the data controller.'
        : 'Polityka prywatności zostanie uzupełniona przed uruchomieniem serwisu. Będzie opisywać przetwarzanie danych, pliki cookies, prawa użytkowników oraz dane kontaktowe administratora danych.',
      headerLabel: english ? 'Site header' : 'Nagłówek serwisu',
      language: english ? 'Language' : 'Wersja językowa',
      hidePanel: english ? 'Hide' : 'Ukryj',
      mainMenu: english ? 'Main menu' : 'Główne menu',
      mobileMenu: english ? 'Mobile menu' : 'Menu mobilne',
      quickActions: english ? 'Quick actions' : 'Szybkie akcje',
      reducedMotion: english ? 'Reduced motion' : 'Ograniczenie animacji',
      search: english ? 'Search' : 'Szukaj',
      searchHint: english
        ? 'The next step is to connect this field to product indexes from the CMS.'
        : 'Następny krok to podpięcie tego pola do indeksów produktów z CMS.',
      searchPanel: english ? 'Product search panel' : 'Panel wyszukiwarki produktów',
      searchPlaceholder: english ? 'Product name, category or tag' : 'Nazwa produktu, kategoria albo tag',
      searchProducts: english ? 'Search products' : 'Wyszukaj produkty',
      showPanel: english ? 'Show' : 'Pokaż',
      shopAria: english ? 'In The Rabbit Burrow - shop' : 'W Króliczej Norze - sklep',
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
