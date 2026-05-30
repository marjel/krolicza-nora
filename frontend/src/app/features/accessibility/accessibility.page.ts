import { Component, inject } from '@angular/core';
import { UiPreferencesStore } from '../../core/ui-preferences.store';

@Component({
  selector: 'app-accessibility-page',
  template: `
    <section class="content-band page-intro" aria-labelledby="accessibility-title"><p class="eyebrow">Dost&#x119;pno&#x15B;&#x107;</p><h1 id="accessibility-title">Ustawienia dost&#x119;pno&#x15B;ci.</h1><p>Panel b&#x119;dzie rozwijany o kontrast, rozmiary tekstu, ograniczenie ruchu i deklaracj&#x119; dost&#x119;pno&#x15B;ci.</p></section>
    <section class="content-band settings-list" aria-label="Ustawienia dost&#x119;pno&#x15B;ci"><button type="button" (click)="ui.toggleLargeText()" [attr.aria-pressed]="ui.largeText()">Wi&#x119;kszy tekst: {{ ui.largeText() ? 'w&#x142;&#x105;czony' : 'wy&#x142;&#x105;czony' }}</button><button type="button" (click)="ui.toggleReducedMotion()" [attr.aria-pressed]="ui.reducedMotion()">Ograniczenie animacji: {{ ui.reducedMotion() ? 'w&#x142;&#x105;czone' : 'wy&#x142;&#x105;czone' }}</button><div class="theme-switcher" aria-label="Motyw kolorystyczny">@for (theme of ui.themes; track theme.name) { <button type="button" [class.is-active]="ui.activeTheme() === theme.name" [attr.aria-pressed]="ui.activeTheme() === theme.name" (click)="ui.setTheme(theme.name)">{{ theme.label }}</button> }</div></section>
  `,
})
export class AccessibilityPage { protected readonly ui = inject(UiPreferencesStore); }
