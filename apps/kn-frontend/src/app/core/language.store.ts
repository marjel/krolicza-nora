import { Injectable, signal } from '@angular/core';

export type LanguageCode = 'pl' | 'en';

@Injectable({ providedIn: 'root' })
export class LanguageStore {
  readonly languages: { code: LanguageCode; label: string }[] = [
    { code: 'pl', label: 'PL' },
    { code: 'en', label: 'EN' },
  ];

  /**
   * The English version is switched off for now: the switcher is hidden and the site always
   * starts in Polish, even for visitors who chose English before. Set to true to bring it back.
   */
  readonly switchingEnabled = false;

  readonly activeLanguage = signal<LanguageCode>('pl');

  constructor() {
    const storedLanguage = this.switchingEnabled ? localStorage.getItem('krolicza-nora-language') : null;
    this.setLanguage(storedLanguage === 'en' ? 'en' : 'pl', false);
  }

  setLanguage(language: LanguageCode, persist = true): void {
    const previousLanguage = this.activeLanguage();
    this.activeLanguage.set(language);
    document.documentElement.lang = language;

    if (persist) {
      localStorage.setItem('krolicza-nora-language', language);

      if (previousLanguage !== language) {
        window.location.reload();
      }
    }
  }
}
