import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/** Shown instead of a CMS page that has no content yet. */
@Component({
  selector: 'app-under-construction',
  imports: [MatIconModule, RouterLink],
  template: `
    <section class="content-band page-heading">
      <p class="eyebrow">Strona w budowie</p>
      <h1>{{ title() }}</h1>
      <div class="content-title-separator" aria-hidden="true"></div>
    </section>
    <section class="content-band under-construction">
      <mat-icon class="under-construction-icon" aria-hidden="true">construction</mat-icon>
      <div class="under-construction-copy">
        <h2>Pracujemy nad tą stroną</h2>
        <p>Treść pojawi się tu wkrótce. Dziękujemy za cierpliwość!</p>
        <p>
          W pilnej sprawie dotyczącej królika zadzwoń: <a href="tel:+48787569833">+48 787 569 833</a>.
        </p>
        <div class="under-construction-actions">
          <a class="primary-action" routerLink="/">Strona główna</a>
          <a class="secondary-action" routerLink="/kontakt">Dane i kontakt</a>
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

    .content-title-separator {
      border-top: var(--line-major);
      height: 0;
      margin-top: 1rem;
    }

    .under-construction {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: clamp(1rem, 2vw, 1.75rem);
      align-items: start;
      max-width: 52rem;
      padding-top: 2rem;
    }

    .under-construction-icon {
      font-size: 3rem;
      width: 3rem;
      height: 3rem;
      color: var(--color-accent);
    }

    .under-construction-copy {
      display: grid;
      gap: 0.75rem;
    }

    .under-construction-copy h2,
    .under-construction-copy p {
      margin: 0;
    }

    .under-construction-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-top: 0.75rem;
    }

    @media (max-width: 720px) {
      .under-construction {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class UnderConstructionComponent {
  readonly title = input.required<string>();
}
