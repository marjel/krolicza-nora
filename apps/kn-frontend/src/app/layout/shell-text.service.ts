import { computed, inject, Injectable } from '@angular/core';

import { LanguageStore } from '../core/language.store';

@Injectable({ providedIn: 'root' })
export class ShellTextService {
  private readonly language = inject(LanguageStore);

  readonly text = computed(() => {
    const english = this.language.activeLanguage() === 'en';

    return {
      accessibility: english ? 'Accessibility' : 'Dost\u0119pno\u015b\u0107',
      account: english ? 'Account' : 'Konto',
      cart: english ? 'Cart' : 'Koszyk',
      close: english ? 'Close' : 'Zamknij',
      credits: '\u00a92026 designed and developed by Kr\u00f3liczaNora',
      footerDescription: english
        ? 'Foundation, adoptions and information in one ecosystem.'
        : 'Adopcje, ogłoszenia, blog, mapa fundacji, stowarzyszeń oraz domów tymczasowych a także aktualności i inne informacje o królikach i zapewnianiu im właściwej opieki - w jednym ekosystemie.',
      footerLabel: english ? 'Footer' : 'Stopka',
      privacy: english ? 'Privacy policy' : 'Polityka prywatno\u015bci',
      privacyContent: english
        ? 'This privacy policy will be completed before the service is launched. It will describe data processing, cookies, user rights and contact details of the data controller.'
        : 'Polityka prywatno\u015bci zostanie uzupe\u0142niona przed uruchomieniem serwisu. B\u0119dzie opisywa\u0107 przetwarzanie danych, pliki cookies, prawa u\u017cytkownik\u00f3w oraz dane kontaktowe administratora danych.',
      headerLabel: english ? 'Site header' : 'Nag\u0142\u00f3wek serwisu',
      language: english ? 'Language' : 'Wersja j\u0119zykowa',
      hidePanel: english ? 'Hide' : 'Ukryj',
      mainMenu: english ? 'Main menu' : 'G\u0142\u00f3wne menu',
      mobileMenu: english ? 'Mobile menu' : 'Menu mobilne',
      quickActions: english ? 'Quick actions' : 'Szybkie akcje',
      reducedMotion: english ? 'Reduced motion' : 'Ograniczenie animacji',
      search: english ? 'Search' : 'Szukaj',
      searchHint: english
        ? 'The next step is to connect this field to CMS content indexes.'
        : 'Nast\u0119pny krok to podpi\u0119cie tego pola do indeks\u00f3w tre\u015bci z CMS.',
      searchPanel: english ? 'Search panel' : 'Panel wyszukiwarki',
      searchPlaceholder: english ? 'Page, article, adoption or tag' : 'Strona, artyku\u0142, adopcja albo tag',
      searchProducts: english ? 'Search content' : 'Wyszukaj tre\u015bci',
      showPanel: english ? 'Show' : 'Poka\u017c',
      skip: english ? 'Skip to content' : 'Przejd\u017a do tre\u015bci',
      submenuPanel: english ? 'Subcategory panel' : 'Panel podkategorii',
      textSize: english ? 'Larger text' : 'Wi\u0119kszy tekst',
      theme: english ? 'Color theme' : 'Motyw kolorystyczny',
      toggleCategory: english ? 'Toggle category' : 'Prze\u0142\u0105cz kategori\u0119',
      toggleMenu: english ? 'Toggle menu' : 'Prze\u0142\u0105cz menu',
      on: english ? 'on' : 'w\u0142\u0105czony',
      off: english ? 'off' : 'wy\u0142\u0105czony',
    };
  });
}
