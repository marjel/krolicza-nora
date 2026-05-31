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
}
