import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { SocialNetwork } from '../../core/social-profiles';

/** Logo of a social network (decorative; the surrounding link carries the name). */
@Component({
  selector: 'app-social-icon',
  imports: [MatIconModule],
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      display: inline-grid;
      place-items: center;
    }

    svg,
    mat-icon {
      width: 1em;
      height: 1em;
      font-size: 1em;
      fill: currentColor;
    }

    svg[fill='none'] {
      fill: none;
    }
  `,
  template: `
    @switch (network()) {
      @case ('facebook') {
        <svg viewBox="0 0 24 24"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21z" /></svg>
      }
      @case ('instagram') {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" stroke="none" /></svg>
      }
      @case ('youtube') {
        <svg viewBox="0 0 24 24"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z" /></svg>
      }
      @case ('tiktok') {
        <svg viewBox="0 0 24 24"><path d="M16.6 3c.3 2.3 1.7 3.8 4 4v3.1c-1.4.1-2.7-.3-4-1.1v6.1c0 3.6-3.3 6.1-6.8 5.2-3.9-1-5-6-2.1-8.6 1.2-1.1 2.9-1.6 4.5-1.3v3.3c-.4-.1-.8-.2-1.3-.1-1.6.2-2.4 2.1-1.4 3.4 1.2 1.5 3.7.8 3.8-1.3V3z" /></svg>
      }
      @default {
        <mat-icon>public</mat-icon>
      }
    }
  `,
})
export class SocialIconComponent {
  readonly network = input.required<SocialNetwork>();
}
