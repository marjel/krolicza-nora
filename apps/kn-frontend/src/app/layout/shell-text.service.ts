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
      close: english ? 'Close' : 'Zamknij',
      cookieSettings: english ? 'Cookie settings' : 'Ustawienia cookies',
      credits: '\u00a92026 designed and developed by Kr\u00f3liczaNora',
      footerDescription: english
        ? 'Foundation, adoptions and information in one ecosystem.'
        : 'Adopcje, ogłoszenia, blog, a także aktualności i inne informacje o królikach i zapewnianiu im właściwej opieki - w jednym ekosystemie.',
      footerLabel: english ? 'Footer' : 'Stopka',
      privacy: english ? 'Privacy policy' : 'Polityka prywatno\u015bci',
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
      searchContent: english ? 'Search content' : 'Wyszukaj tre\u015bci',
      showPanel: english ? 'Show' : 'Poka\u017c',
      skip: english ? 'Skip to content' : 'Przejd\u017a do tre\u015bci',
      submenuPanel: english ? 'Subcategory panel' : 'Panel podkategorii',
      textSize: english ? 'Larger text' : 'Wi\u0119kszy tekst',
      theme: english ? 'Color theme' : 'Motyw kolorystyczny',
      toggleCategory: english ? 'Toggle category' : 'Prze\u0142\u0105cz kategori\u0119',
      toggleMenu: english ? 'Toggle menu' : 'Prze\u0142\u0105cz menu',
      urgentHelp: english ? 'Urgent help' : 'Pilna pomoc',
      favorites: english ? 'Watched' : 'Obserwowane',
      contact: english ? 'Details & contact' : 'Dane i kontakt',
      howToHelp: english ? 'How to help' : 'Jak pom\u00f3c',
      adoptions: english ? 'Adoptions' : 'Adopcje',
      myAccount: english ? 'My account' : 'Moje konto',
      urgentHelpHint: english
        ? 'A rabbit in need? Intervention and capture help in Wielkopolska'
        : 'Kr\u00f3lik w potrzebie? Pomoc w interwencji i od\u0142owie w Wielkopolsce',
      urgentFooterTitle: english ? 'A rabbit in need?' : 'Kr\u00f3lik w potrzebie?',
      urgentFooterBody: english
        ? 'We advise and help with interventions and capturing rabbits in Wielkopolska.'
        : 'Doradzimy i pomo\u017cemy w interwencji lub z\u0142apaniu kr\u00f3lika w Wielkopolsce.',
      urgentFooterLink: english ? 'How we can help' : 'Jak mo\u017cemy pom\u00f3c',
      on: english ? 'on' : 'w\u0142\u0105czony',
      off: english ? 'off' : 'wy\u0142\u0105czony',
    };
  });
}
