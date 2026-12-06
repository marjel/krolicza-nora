import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import type { PetitionListItem } from '@krolicza-nora/contracts';
import { catchError, of } from 'rxjs';

import { AuthStore } from '../../core/auth.store';
import { CmsPageContent } from '../../core/cms-content';
import { ContentApiService } from '../../core/content-api.service';
import { SitePageTemplateComponent } from '../content-page/templates/site-page-template.component';
import { PetitionsApiService } from './petitions-api.service';
import { PetitionTextsService } from './petitions.texts';

@Component({
  selector: 'app-petitions-list-page',
  imports: [DatePipe, DecimalPipe, MatIconModule, RouterLink, SitePageTemplateComponent],
  styleUrl: './petitions.css',
  template: `
    <!-- Introduction: the CMS page "petycje", edited like any other page (pencil icon). -->
    <app-site-page-template [content]="intro()" />

    <div class="content-band petition-separator" aria-hidden="true"></div>

    <section class="content-band" aria-labelledby="petitions-list-title">
      <div class="petition-section-head">
        <h2 id="petitions-list-title">{{ t().listHeading }}</h2>
        @if (auth.isAdmin()) {
          <div class="petition-actions is-plain">
            <a class="secondary-action" routerLink="/admin/petycje">
              <span>Zarządzaj petycjami</span>
              <mat-icon aria-hidden="true">chevron_right</mat-icon>
            </a>
          </div>
        }
      </div>

      @if (state() === 'loading') {
        <p class="petition-small" role="status">…</p>
      } @else if (state() === 'error') {
        <p class="petition-alert is-error" role="alert">{{ t().loadError }}</p>
      } @else if (!items().length) {
        <p class="petition-alert">{{ t().emptyList }}</p>
      } @else {
        <ul class="petition-grid">
          @for (petition of items(); track petition.slug) {
            <li>
              <article class="petition-block">
                <p class="petition-status" [class.is-active]="petition.status === 'ACTIVE'">{{ t().status[petition.status] }}</p>
                <h3>
                  <a [routerLink]="['/dzialania/petycje', petition.slug]">{{ petition.title }}</a>
                </h3>
                <p>{{ petition.summary }}</p>
                <p class="petition-meta">
                  <span>{{ t().published }}: {{ petition.publishedAt | date: 'longDate' }}</span>
                  <span>{{ t().confirmedCount }}: <strong>{{ petition.confirmedCount | number }}</strong></span>
                </p>
                <div class="petition-actions">
                  <a class="secondary-action" [routerLink]="['/dzialania/petycje', petition.slug]">
                    <span>{{ t().readPetition }}</span>
                    <mat-icon aria-hidden="true">chevron_right</mat-icon>
                  </a>
                  @if (petition.status === 'ACTIVE') {
                    <a class="primary-action" [routerLink]="['/dzialania/petycje', petition.slug, 'podpisz']">
                      <span>{{ t().signButton }}</span>
                      <mat-icon aria-hidden="true">chevron_right</mat-icon>
                    </a>
                  }
                </div>
              </article>
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class PetitionsListPage {
  private readonly api = inject(PetitionsApiService);
  private readonly content = inject(ContentApiService);
  protected readonly t = inject(PetitionTextsService).t;
  protected readonly auth = inject(AuthStore);

  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly items = signal<PetitionListItem[]>([]);

  private readonly page = toSignal(this.content.getPage('petycje').pipe(catchError(() => of(null))), { initialValue: null });

  /** CMS page when it exists, otherwise the introduction from the specification. */
  protected readonly intro = computed<CmsPageContent>(() => {
    const page = this.page();
    const hasCmsPage = page && (page.main?.body || page.body) && page.title !== 'petycje';
    if (hasCmsPage) return page;

    return {
      slug: 'petycje',
      template: 'site',
      eyebrow: 'Fundacja',
      title: this.t().pageTitle,
      body: this.t().introFallback.map((paragraph) => `<p>${paragraph}</p>`).join(''),
      sections: [],
    };
  });

  constructor() {
    this.api.list().subscribe({
      next: (list) => {
        this.items.set(list.items);
        this.state.set('ready');
      },
      error: () => this.state.set('error'),
    });
  }
}
