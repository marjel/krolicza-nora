import { Component, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { SiteContactsStore, URGENT_PAGE_PATH } from '../../core/site-contacts.store';

/** Shown instead of a CMS page that has no content yet. Urgent contacts come from the CMS page "Pilna pomoc". */
@Component({
  selector: 'app-under-construction',
  imports: [MatIconModule, RouterLink],
  template: `
    <section class="content-band page-heading">
      <p class="eyebrow">Strona w budowie</p>
      <h1>{{ title() }}</h1>
    </section>
    <section class="content-band under-construction">
      <div class="under-construction-card">
        <span class="under-construction-icon" aria-hidden="true"><mat-icon>construction</mat-icon></span>
        <div class="under-construction-copy">
          <h2>Pracujemy nad tą stroną</h2>
          <p>Treść pojawi się tu wkrótce. Dziękujemy za cierpliwość!</p>
          <div class="under-construction-actions">
            <a class="primary-action" routerLink="/">Strona główna</a>
            <a class="secondary-action" routerLink="/kontakt">Dane i kontakt</a>
          </div>
        </div>
      </div>

      <div class="under-construction-urgent">
        <p><strong>Pilna sprawa dotycząca królika?</strong></p>
        <div class="under-construction-actions">
          @for (contact of contacts.urgentContacts(); track contact.url) {
            <a class="urgent-pill" [href]="contact.url">{{ contact.label }}</a>
          } @empty {
            <a class="urgent-pill" [routerLink]="urgentPagePath">Pilna pomoc</a>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }

    .page-heading {
      padding-bottom: 0;
    }

    .under-construction {
      display: grid;
      gap: var(--space-gutter, 1rem);
      max-width: 52rem;
      margin-left: max(var(--space-gutter, 1rem), (100% - 84rem) / 2);
      padding-top: 2rem;
    }

    .under-construction-card,
    .under-construction-urgent {
      border-radius: var(--radius-xl);
      padding: clamp(1.4rem, 3vw, 2rem);
    }

    .under-construction-card {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: clamp(1rem, 2vw, 1.5rem);
      align-items: start;
      background: var(--color-card);
      box-shadow: var(--shadow-sm);
    }

    .under-construction-icon {
      display: grid;
      place-items: center;
      width: 3.5rem;
      height: 3.5rem;
      border-radius: 50%;
      background: var(--color-surface-muted);
      color: var(--color-eyebrow);
    }

    .under-construction-copy {
      display: grid;
      gap: 0.6rem;
    }

    .under-construction-copy h2,
    .under-construction-copy p,
    .under-construction-urgent p {
      margin: 0;
    }

    .under-construction-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
      margin-top: 0.6rem;
    }

    .under-construction-urgent {
      background: var(--color-accent);
      color: var(--color-accent-text);
    }

    .urgent-pill {
      padding: 0.6rem 1rem;
      border-radius: var(--radius-pill);
      background: var(--color-accent-text);
      color: var(--color-accent);
      font-weight: 700;
      text-decoration: none;
      overflow-wrap: anywhere;
    }

    @media (max-width: 720px) {
      .under-construction-card {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class UnderConstructionComponent {
  readonly title = input.required<string>();
  protected readonly contacts = inject(SiteContactsStore);
  protected readonly urgentPagePath = URGENT_PAGE_PATH;
}
