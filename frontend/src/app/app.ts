import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

type ThemeName = 'forest' | 'sunrise' | 'high-contrast';

interface ThemeOption {
  name: ThemeName;
  label: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('Krolicza Nora');
  protected readonly themes: ThemeOption[] = [
    { name: 'forest', label: 'Las' },
    { name: 'sunrise', label: 'Ognisty brzuch' },
    { name: 'high-contrast', label: 'Kontrast' },
  ];
  protected readonly activeTheme = signal<ThemeName>('forest');

  constructor() {
    const storedTheme = this.readStoredTheme();
    this.setTheme(storedTheme, false);
  }

  protected setTheme(theme: ThemeName, persist = true): void {
    this.activeTheme.set(theme);
    document.documentElement.dataset['theme'] = theme;

    if (persist) {
      localStorage.setItem('krolicza-nora-theme', theme);
    }
  }

  private readStoredTheme(): ThemeName {
    const storedTheme = localStorage.getItem('krolicza-nora-theme');
    return this.isThemeName(storedTheme) ? storedTheme : 'forest';
  }

  private isThemeName(value: string | null): value is ThemeName {
    return value === 'forest' || value === 'sunrise' || value === 'high-contrast';
  }
}
