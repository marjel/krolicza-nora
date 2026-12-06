import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, distinctUntilChanged, map, of, switchMap } from 'rxjs';

import {
  PetitionDetailView,
  PetitionDocumentKind,
  PetitionDocumentView,
  PetitionsApiService,
  petitionErrorCode,
} from './petitions-api.service';
import { PetitionTextsService } from './petitions.texts';

const KIND_ICONS: Record<PetitionDocumentKind, string> = {
  LEGISLATIVE_DRAFT: 'gavel',
  JUSTIFICATION: 'menu_book',
  OTHER: 'description',
};

/**
 * /dzialania/petycje/:slug and /petycje/:slug/:document — the petition and its documents
 * (legislative draft, justification, ...) as tabs with their own URLs. The
 * right block (counter, sign button, all PDFs) stays the same on every tab.
 */
@Component({
  selector: 'app-petition-detail-page',
  imports: [DatePipe, DecimalPipe, MatIconModule, RouterLink],
  styleUrl: './petitions.css',
  template: `
    @if (petition(); as p) {
      <section class="content-band page-heading" aria-labelledby="petition-title">
        <a class="petition-back-link" routerLink="/dzialania/petycje"><mat-icon aria-hidden="true">arrow_back</mat-icon><span>{{ t().backToList }}</span></a>
        <h1 id="petition-title">{{ p.title }}</h1>
        <div class="content-title-separator" aria-hidden="true"></div>
      </section>

      <section class="content-band page-content">
        @if (p.documents.length) {
          <nav class="petition-tabs" [attr.aria-label]="t().documentsTitle">
            <a [routerLink]="['/dzialania/petycje', p.slug]" [class.is-active]="!documentSlug()" [attr.aria-current]="!documentSlug() ? 'page' : null">
              <mat-icon aria-hidden="true">article</mat-icon>
              <span>{{ t().petitionTab }}</span>
            </a>
            @for (document of p.documents; track document.slug) {
              <a
                [routerLink]="['/dzialania/petycje', p.slug, document.slug]"
                [class.is-active]="documentSlug() === document.slug"
                [attr.aria-current]="documentSlug() === document.slug ? 'page' : null"
              >
                <mat-icon aria-hidden="true">{{ icon(document.kind) }}</mat-icon>
                <span>{{ document.tabLabel }}</span>
                @if (document.statusLabel) {
                  <small>· {{ document.statusLabel }}</small>
                }
              </a>
            }
          </nav>
        }

        <div class="petition-layout">
          <div class="petition-main">
            @if (documentSlug()) {
              @if (document(); as d) {
                <div class="petition-document-head">
                  <h2>{{ d.title }}</h2>
                  <p class="petition-meta">
                    @if (d.statusLabel) { <span class="petition-status">{{ d.statusLabel }}</span> }
                    <span>{{ t().published }}: {{ d.publishedAt | date: 'longDate' }}</span>
                    <span>{{ t().documentVersion }} {{ d.version }}</span>
                  </p>
                </div>

                <div class="rich-content" [innerHTML]="d.content"></div>

                @if (d.kind === 'LEGISLATIVE_DRAFT') {
                  <p class="petition-alert">{{ t().draftNote }}</p>
                }

                <div class="petition-actions">
                  @if (d.pdfUrl) {
                    <a class="secondary-action" [href]="d.pdfUrl" download>
                      <span>{{ downloadLabel() }}</span>
                      <mat-icon aria-hidden="true">download</mat-icon>
                    </a>
                  }
                  @if (p.status === 'ACTIVE') {
                    <a class="primary-action" [routerLink]="['/dzialania/petycje', p.slug, 'podpisz']">
                      <span>{{ signLabel() }}</span>
                      <mat-icon aria-hidden="true">chevron_right</mat-icon>
                    </a>
                  }
                </div>

                @if (d.previousVersions.length) {
                  <div class="petition-block">
                    <h2>{{ t().previousVersions }}</h2>
                    <ul class="petition-recipients">
                      @for (version of d.previousVersions; track version.version) {
                        <li>
                          <strong>{{ t().documentVersion }} {{ version.version }}</strong>
                          <span>
                            {{ version.publishedAt | date: 'longDate' }}
                            @if (version.statusLabel) { · {{ version.statusLabel }} }
                            @if (version.pdfUrl) { · <a [href]="version.pdfUrl" download>PDF</a> }
                          </span>
                        </li>
                      }
                    </ul>
                  </div>
                }
              } @else if (documentError()) {
                <p class="petition-alert is-error" role="alert">{{ documentError() }}</p>
              } @else {
                <p class="petition-small" role="status">…</p>
              }
            } @else {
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

              @if (hasDraft()) {
                <p class="petition-alert">{{ t().draftNote }}</p>
              }

              <div class="petition-actions">
                @if (p.status === 'ACTIVE') {
                  <a class="primary-action" [routerLink]="['/dzialania/petycje', p.slug, 'podpisz']">
                    <span>{{ signLabel() }}</span>
                    <mat-icon aria-hidden="true">chevron_right</mat-icon>
                  </a>
                }
                @if (p.pdfUrl) {
                  <a class="secondary-action" [href]="p.pdfUrl" download>
                    <span>{{ downloadLabel() }}</span>
                    <mat-icon aria-hidden="true">download</mat-icon>
                  </a>
                }
                @for (link of p.buttons.links; track $index) {
                  @if (link.url.startsWith('/')) {
                    <a class="secondary-action" [routerLink]="link.url">
                      <span>{{ link.label }}</span>
                      <mat-icon aria-hidden="true">chevron_right</mat-icon>
                    </a>
                  } @else {
                    <a class="secondary-action" [href]="link.url" target="_blank" rel="noopener noreferrer">
                      <span>{{ link.label }}</span>
                      <mat-icon aria-hidden="true">open_in_new</mat-icon>
                    </a>
                  }
                }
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
                <a class="primary-action" [routerLink]="['/dzialania/petycje', p.slug, 'podpisz']">
                  <span>{{ signLabel() }}</span>
                  <mat-icon aria-hidden="true">chevron_right</mat-icon>
                </a>
              </div>
            } @else {
              <p class="petition-alert">{{ t().closedInfo }}</p>
            }

            @if (p.pdfUrl || p.documents.length) {
              <div class="petition-downloads">
                <p class="petition-status">{{ t().documentsTitle }}</p>
                <ul>
                  @if (p.pdfUrl) {
                    <li>
                      <a [href]="p.pdfUrl" download>
                        <mat-icon aria-hidden="true">download</mat-icon>
                        <span>{{ t().petitionTab }} · {{ t().version }} {{ p.version }}</span>
                      </a>
                    </li>
                  }
                  @for (document of p.documents; track document.slug) {
                    @if (document.pdfUrl) {
                      <li>
                        <a [href]="document.pdfUrl" download>
                          <mat-icon aria-hidden="true">download</mat-icon>
                          <span>{{ document.tabLabel }} · {{ document.publishedAt | date: 'shortDate' }}</span>
                        </a>
                      </li>
                    }
                  }
                </ul>
              </div>
            }

            <p class="petition-meta">
              <span>{{ t().published }}: {{ p.publishedAt | date: 'longDate' }}</span>
              <span>{{ t().version }} {{ p.version }}</span>
            </p>
            <p class="petition-small">
              <a [routerLink]="['/dzialania/petycje', p.slug, 'wycofaj']">{{ withdrawLabel() }}</a>
            </p>
          </aside>
        </div>
      </section>
    } @else {
      <section class="content-band page-heading">
        <a class="petition-back-link" routerLink="/dzialania/petycje"><mat-icon aria-hidden="true">arrow_back</mat-icon><span>{{ t().backToList }}</span></a>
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
  private readonly route = inject(ActivatedRoute);
  protected readonly t = this.texts.t;

  protected readonly petition = signal<PetitionDetailView | null>(null);
  protected readonly document = signal<PetitionDocumentView | null>(null);
  protected readonly documentSlug = signal<string | null>(null);
  protected readonly documentError = signal('');
  protected readonly error = signal(false);
  protected readonly errorText = signal('');
  // Labels edited in the panel, with the standard texts as fallback.
  protected readonly signLabel = computed(() => this.petition()?.buttons?.sign || this.t().signButton);
  protected readonly downloadLabel = computed(() => this.petition()?.buttons?.download || this.t().downloadPdf);
  protected readonly withdrawLabel = computed(() => this.petition()?.buttons?.withdraw || this.t().withdrawLink);
  protected readonly hasDraft = computed(() => this.petition()?.documents.some((d) => d.kind === 'LEGISLATIVE_DRAFT') ?? false);

  constructor() {
    // The petition is loaded once per slug; switching tabs only loads the document.
    this.route.paramMap
      .pipe(
        map((params) => params.get('slug') ?? ''),
        distinctUntilChanged(),
        switchMap((slug) => this.api.detail(slug)),
      )
      .subscribe({
        next: (petition) => {
          this.petition.set(petition);
          this.updateTitle();
        },
        error: (error) => {
          this.error.set(true);
          this.errorText.set(petitionErrorCode(error) === 'PETITION_NOT_FOUND' ? this.t().notFound : this.t().loadError);
        },
      });

    this.route.paramMap
      .pipe(
        map((params) => ({ slug: params.get('slug') ?? '', document: params.get('document') })),
        distinctUntilChanged((a, b) => a.slug === b.slug && a.document === b.document),
        switchMap(({ slug, document }) => {
          this.documentSlug.set(document);
          this.document.set(null);
          this.documentError.set('');
          if (!document) return of(null);
          // Errors are handled per tab so the stream keeps working for the next one.
          return this.api.document(slug, document).pipe(
            catchError((error) => {
              this.documentError.set(petitionErrorCode(error) === 'PETITION_NOT_FOUND' ? this.t().notFound : this.t().loadError);
              return of(null);
            }),
          );
        }),
      )
      .subscribe((document) => {
        this.document.set(document);
        this.updateTitle();
      });
  }

  protected icon(kind: PetitionDocumentKind): string {
    return KIND_ICONS[kind] ?? 'description';
  }

  private updateTitle(): void {
    const petition = this.petition();
    if (!petition) return;
    const document = this.document();
    this.title.setTitle(`${document ? `${document.title} — ` : ''}${petition.title} | Królicza Nora`);
  }
}
