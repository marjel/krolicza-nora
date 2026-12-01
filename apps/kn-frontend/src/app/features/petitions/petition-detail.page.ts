import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';

import { PetitionDetailView, PetitionsApiService, petitionErrorCode } from './petitions-api.service';
import { PetitionTextsService } from './petitions.texts';

@Component({
  selector: 'app-petition-detail-page',
  imports: [DatePipe, DecimalPipe, MatIconModule, RouterLink],
  styleUrl: './petitions.css',
  template: `
    @if (petition(); as p) {
      <section class="content-band page-heading" aria-labelledby="petition-title">
        <p class="eyebrow"><a routerLink="/petycje">{{ t().pageTitle }}</a></p>
        <h1 id="petition-title">{{ p.title }}</h1>
        <div class="content-title-separator" aria-hidden="true"></div>
      </section>

      <section class="content-band page-content">
        <div class="petition-layout">
          <div class="petition-main">
            <p class="petition-lead">{{ p.summary }}</p>

            <div class="petition-block">
              <h2>{{ t().recipients }}</h2>
              <ul class="petition-recipients">
                @for (recipient of p.recipients; track $index) {
                  <li>
                    <strong>{{ recipient.name }}</strong>
                    @if (recipient.description) { <span>{{ recipient.description }}</span> }
                    @if (recipient.address) { <span>{{ recipient.address }}</span> }
                    @if (recipient.websiteUrl) {
                      <span><a [href]="recipient.websiteUrl" rel="noopener noreferrer" target="_blank">{{ recipient.websiteUrl }}</a></span>
                    }
                  </li>
                }
              </ul>
            </div>

            <div class="rich-content" [innerHTML]="p.content"></div>

            <div class="petition-actions">
              @if (p.status === 'ACTIVE') {
                <a class="primary-action" [routerLink]="['/petycje', p.slug, 'podpisz']">
                  <span>{{ t().signButton }}</span>
                  <mat-icon aria-hidden="true">chevron_right</mat-icon>
                </a>
              }
              @if (p.pdfUrl) {
                <a class="secondary-action" [href]="p.pdfUrl" download>
                  <span>{{ t().downloadPdf }}</span>
                  <mat-icon aria-hidden="true">download</mat-icon>
                </a>
              }
              <a class="secondary-action" routerLink="/petycje">
                <span>{{ t().backToList }}</span>
                <mat-icon aria-hidden="true">chevron_right</mat-icon>
              </a>
            </div>

            @if (p.previousVersions.length) {
              <div class="petition-block">
                <h2>{{ t().previousVersions }}</h2>
                <ul class="petition-recipients">
                  @for (version of p.previousVersions; track version.version) {
                    <li>
                      <strong>{{ t().version }} {{ version.version }}</strong>
                      <span>
                        {{ version.publishedAt | date: 'longDate' }}
                        @if (version.pdfUrl) { · <a [href]="version.pdfUrl" download>PDF</a> }
                      </span>
                    </li>
                  }
                </ul>
              </div>
            }
          </div>

          <aside class="petition-block petition-aside" [attr.aria-label]="t().confirmedCount">
            <p class="petition-status" [class.is-active]="p.status === 'ACTIVE'">{{ t().status[p.status] }}</p>
            <p class="petition-counter" aria-live="polite">
              <strong>{{ p.confirmedCount | number }}</strong>
              <span>{{ t().confirmedCount }}</span>
            </p>
            @if (p.status === 'ACTIVE') {
              <div class="petition-actions is-stacked">
                <a class="primary-action" [routerLink]="['/petycje', p.slug, 'podpisz']">
                  <span>{{ t().signButton }}</span>
                  <mat-icon aria-hidden="true">chevron_right</mat-icon>
                </a>
                @if (p.pdfUrl) {
                  <a class="secondary-action" [href]="p.pdfUrl" download>
                    <span>{{ t().downloadPdf }}</span>
                    <mat-icon aria-hidden="true">download</mat-icon>
                  </a>
                }
              </div>
            } @else {
              <p class="petition-alert">{{ t().closedInfo }}</p>
              @if (p.pdfUrl) {
                <div class="petition-actions is-stacked">
                  <a class="secondary-action" [href]="p.pdfUrl" download>
                    <span>{{ t().downloadPdf }}</span>
                    <mat-icon aria-hidden="true">download</mat-icon>
                  </a>
                </div>
              }
            }
            <p class="petition-meta">
              <span>{{ t().published }}: {{ p.publishedAt | date: 'longDate' }}</span>
              <span>{{ t().version }} {{ p.version }}</span>
            </p>
            <p class="petition-small">
              <a [routerLink]="['/petycje', p.slug, 'wycofaj']">{{ t().withdrawLink }}</a>
            </p>
          </aside>
        </div>
      </section>
    } @else {
      <section class="content-band page-heading">
        <p class="eyebrow"><a routerLink="/petycje">{{ t().pageTitle }}</a></p>
        <h1>{{ error() ? t().notFound : '…' }}</h1>
        <div class="content-title-separator" aria-hidden="true"></div>
      </section>
      @if (error()) {
        <section class="content-band page-content">
          <p class="petition-alert is-error" role="alert">{{ errorText() }}</p>
        </section>
      }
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
