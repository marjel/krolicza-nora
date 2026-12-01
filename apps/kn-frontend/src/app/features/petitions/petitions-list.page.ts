import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import type { PetitionListItem } from '@krolicza-nora/contracts';
import { catchError, map, of } from 'rxjs';

import { AuthStore } from '../../core/auth.store';
import { ContentApiService } from '../../core/content-api.service';
import { PetitionsApiService } from './petitions-api.service';
import { PetitionTextsService } from './petitions.texts';

@Component({
  selector: 'app-petitions-list-page',
  imports: [DatePipe, DecimalPipe, RouterLink],
  styleUrl: './petitions.css',
  template: `
    <section class="content-band page-heading" aria-labelledby="petitions-title">
      <h1 id="petitions-title">{{ intro().title || t().pageTitle }}</h1>
      <div class="content-title-separator" aria-hidden="true"></div>
    </section>

    <section class="content-band page-content petition-narrow">
      @if (intro().body) {
        <div class="rich-content" [innerHTML]="intro().body"></div>
      } @else {
        @for (paragraph of t().introFallback; track $index) {
          <p>{{ paragraph }}</p>
        }
      }

      @if (auth.isAdmin()) {
        <p class="petition-alert"><a routerLink="/admin/petycje">Zarządzaj petycjami (panel administracyjny)</a></p>
      }

      <h2>{{ t().listHeading }}</h2>
      @if (state() === 'loading') {
        <p role="status">…</p>
      } @else if (state() === 'error') {
        <p class="petition-alert is-error" role="alert">{{ t().loadError }}</p>
      } @else if (!items().length) {
        <p>{{ t().emptyList }}</p>
      } @else {
        <ul class="petition-list">
          @for (petition of items(); track petition.slug) {
            <li class="petition-card">
              <h3>
                <a [routerLink]="['/petycje', petition.slug]">{{ petition.title }}</a>
              </h3>
              <p class="petition-meta">
                <span class="petition-status" [class.is-active]="petition.status === 'ACTIVE'">{{ t().status[petition.status] }}</span>
                <span>{{ t().published }}: {{ petition.publishedAt | date: 'longDate' }}</span>
                <span>{{ t().confirmedCount }}: <strong>{{ petition.confirmedCount | number }}</strong></span>
              </p>
              <p>{{ petition.summary }}</p>
              <p><a [routerLink]="['/petycje', petition.slug]">{{ t().readPetition }}</a></p>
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
  // Introduction is edited in the CMS (page "petycje"), independently of the petitions.
  private readonly page = toSignal(
    this.content.getPage('petycje').pipe(
      map((page) => ({ title: page.title === 'petycje' ? '' : page.title, body: page.body ?? '' })),
      catchError(() => of({ title: '', body: '' })),
    ),
    { initialValue: { title: '', body: '' } },
  );
  protected readonly intro = computed(() => this.page());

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
