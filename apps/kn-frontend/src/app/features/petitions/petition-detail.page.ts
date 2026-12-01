import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';

import { PetitionDetailView, PetitionsApiService, petitionErrorCode } from './petitions-api.service';
import { PetitionTextsService } from './petitions.texts';

@Component({
  selector: 'app-petition-detail-page',
  imports: [DatePipe, DecimalPipe, MatButtonModule, RouterLink],
  styleUrl: './petitions.css',
  template: `
    @if (petition(); as p) {
      <section class="content-band page-heading" aria-labelledby="petition-title">
        <p class="eyebrow"><a routerLink="/petycje">{{ t().backToList }}</a></p>
        <h1 id="petition-title">{{ p.title }}</h1>
        <div class="content-title-separator" aria-hidden="true"></div>
      </section>

      <section class="content-band page-content petition-narrow">
        <p class="petition-meta">
          <span class="petition-status" [class.is-active]="p.status === 'ACTIVE'">{{ t().status[p.status] }}</span>
          <span>{{ t().published }}: {{ p.publishedAt | date: 'longDate' }}</span>
          <span>{{ t().version }} {{ p.version }}</span>
        </p>

        <p class="petition-counter" aria-live="polite">
          <strong>{{ p.confirmedCount | number }}</strong>
          <span>{{ t().confirmedCount }}</span>
        </p>

        <div class="petition-actions">
          @if (p.status === 'ACTIVE') {
            <a mat-flat-button [routerLink]="['/petycje', p.slug, 'podpisz']">{{ t().signButton }}</a>
          } @else {
            <p class="petition-alert">{{ t().closedInfo }}</p>
          }
          @if (p.pdfUrl) {
            <a mat-stroked-button [href]="p.pdfUrl" download>{{ t().downloadPdf }}</a>
          }
        </div>

        <p class="lead">{{ p.summary }}</p>

        <h2>{{ t().recipients }}</h2>
        <ul class="petition-recipients">
          @for (recipient of p.recipients; track $index) {
            <li>
              <strong>{{ recipient.name }}</strong>
              @if (recipient.description) { <p>{{ recipient.description }}</p> }
              @if (recipient.address) { <p>{{ recipient.address }}</p> }
              @if (recipient.websiteUrl) { <p><a [href]="recipient.websiteUrl" rel="noopener noreferrer" target="_blank">{{ recipient.websiteUrl }}</a></p> }
            </li>
          }
        </ul>

        <div class="rich-content" [innerHTML]="p.content"></div>

        <div class="petition-actions">
          @if (p.status === 'ACTIVE') {
            <a mat-flat-button [routerLink]="['/petycje', p.slug, 'podpisz']">{{ t().signButton }}</a>
          }
          @if (p.pdfUrl) {
            <a [href]="p.pdfUrl" download>{{ t().downloadPdf }}</a>
          }
        </div>

        @if (p.previousVersions.length) {
          <h2>{{ t().previousVersions }}</h2>
          <ul>
            @for (version of p.previousVersions; track version.version) {
              <li>
                {{ t().version }} {{ version.version }} ({{ version.publishedAt | date: 'longDate' }})
                @if (version.pdfUrl) { — <a [href]="version.pdfUrl" download>PDF</a> }
              </li>
            }
          </ul>
        }

        <p class="petition-footer-note">
          <a [routerLink]="['/petycje', p.slug, 'wycofaj']">{{ t().withdrawLink }}</a>
        </p>
      </section>
    } @else {
      <section class="content-band page-content petition-narrow">
        <p [class.petition-alert]="error()" [class.is-error]="error()" role="status">{{ error() ? errorText() : '…' }}</p>
        <p><a routerLink="/petycje">{{ t().backToList }}</a></p>
      </section>
    }
  `,
})
export class PetitionDetailPage {
  private readonly api = inject(PetitionsApiService);
  private readonly title = inject(Title);
  private readonly texts = inject(PetitionTextsService);
  protected readonly t = this.texts.t;

  protected readonly petition = signal<PetitionDetailView | null>(null);
  protected readonly error = signal(false);
  protected readonly errorText = signal('');

  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(
        map((params) => params.get('slug') ?? ''),
        switchMap((slug) => this.api.detail(slug)),
      )
      .subscribe({
        next: (petition) => {
          this.petition.set(petition);
          this.title.setTitle(`${petition.title} | Królicza Nora`);
        },
        error: (error) => {
          this.error.set(true);
          this.errorText.set(petitionErrorCode(error) === 'PETITION_NOT_FOUND' ? this.t().notFound : this.t().loadError);
        },
      });
  }
}
