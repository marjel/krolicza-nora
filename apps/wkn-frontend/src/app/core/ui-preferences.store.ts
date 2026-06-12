import { Injectable, signal } from '@angular/core';

export type ThemeName = 'forest' | 'sunrise' | 'high-contrast';

export interface ThemeOption {
  name: ThemeName;
  label: string;
}

@Injectable({ providedIn: 'root' })
export class UiPreferencesStore {
  readonly themes: ThemeOption[] = [
    { name: 'forest', label: 'Las' },
    { name: 'sunrise', label: 'Ognisty brzuch' },
    { name: 'high-contrast', label: 'Kontrast' },
  ];

  readonly activeTheme = signal<ThemeName>('forest');
  readonly largeText = signal(false);
  readonly reducedMotion = signal(false);

  constructor() {
    this.setTheme(this.readStoredTheme(), false);
    this.largeText.set(localStorage.getItem('krolicza-nora-large-text') === 'true');
    this.reducedMotion.set(localStorage.getItem('krolicza-nora-reduced-motion') === 'true');
    this.syncAccessibilityAttributes();
  }

  setTheme(theme: ThemeName, persist = true): void {
    this.activeTheme.set(theme);
    document.documentElement.dataset['theme'] = theme;

    if (persist) {
      localStorage.setItem('krolicza-nora-theme', theme);
    }
  }

  toggleLargeText(): void {
    this.largeText.update((value) => !value);
    localStorage.setItem('krolicza-nora-large-text', String(this.largeText()));
    this.syncAccessibilityAttributes();
  }

  toggleReducedMotion(): void {
    this.reducedMotion.update((value) => !value);
    localStorage.setItem('krolicza-nora-reduced-motion', String(this.reducedMotion()));
    this.syncAccessibilityAttributes();
  }

  private readStoredTheme(): ThemeName {
    const storedTheme = localStorage.getItem('krolicza-nora-theme');
    return this.isThemeName(storedTheme) ? storedTheme : 'forest';
  }

  private isThemeName(value: string | null): value is ThemeName {
    return value === 'forest' || value === 'sunrise' || value === 'high-contrast';
  }

  private syncAccessibilityAttributes(): void {
    document.documentElement.dataset['largeText'] = String(this.largeText());
    document.documentElement.dataset['reducedMotion'] = String(this.reducedMotion());
  }
}
