import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';

import { ConfirmationService } from '../../../core/confirmation.service';
import { NotificationService } from '../../../core/notification.service';
import { RichTextEditorComponent } from '../../../shared/rich-text-editor/rich-text-editor.component';
import { AdminPetitionDocumentsComponent } from './admin-petition-documents.component';
import {
  AdminPetition,
  AdminPetitionStats,
  AdminPetitionVersion,
  AdminRecipient,
  PetitionsApiService,
  petitionErrorCode,
  petitionErrorFields,
} from '../petitions-api.service';
import { adminPetitionError } from './admin-petition-errors';

@Component({
  selector: 'app-admin-petition-edit-page',
  imports: [AdminPetitionDocumentsComponent, DatePipe, FormsModule, MatButtonModule, RichTextEditorComponent, RouterLink],
  styleUrl: '../petitions.css',
  template: `
    <section class="content-band page-heading">
      <p class="eyebrow"><a routerLink="/admin/petycje">Wszystkie petycje</a></p>
      <h1>{{ draft()?.title || currentTitle() || petition()?.slug || 'Petycja' }}</h1>
      <div class="content-title-separator" aria-hidden="true"></div>
    </section>

    @if (petition(); as p) {
      <section class="content-band page-content">
        <p class="petition-meta">
          <span class="petition-status" [class.is-active]="p.status === 'ACTIVE'">{{ statusLabel[p.status] }}</span>
          <span>adres: <a [routerLink]="['/dzialania/petycje', p.slug]">/dzialania/petycje/{{ p.slug }}</a></span>
          @if (p.publishedAt) { <span>opublikowano {{ p.publishedAt | date: 'medium' }}</span> }
          @if (p.closedAt) { <span>zamknięto {{ p.closedAt | date: 'medium' }}</span> }
        </p>

        <div class="petition-actions">
          @if (p.status === 'ACTIVE') {
            <button mat-stroked-button type="button" (click)="close()" [disabled]="busy()">Zakończ zbieranie poparcia</button>
          }
          @if (p.status === 'CLOSED') {
            <button mat-stroked-button type="button" (click)="archive()" [disabled]="busy()">Archiwizuj</button>
          }
          @if (!draft() && (p.status === 'DRAFT' || p.status === 'ACTIVE')) {
            <button mat-stroked-button type="button" (click)="newVersion()" [disabled]="busy()">Nowa wersja (korekta treści)</button>
          }
          @if (p.status !== 'DRAFT') {
            <button mat-stroked-button type="button" (click)="exportCsv()" [disabled]="busy()">Raport zbiorczy (CSV)</button>
          }
        </div>

        @if (p.status === 'CLOSED' || p.status === 'ARCHIVED') {
          <div class="petition-card petition-narrow">
            <h2>Zakończenie postępowania</h2>
            <p>Data, w której organ zakończył rozpatrywanie petycji. Dane potwierdzonych deklaracji zostaną usunięte 12 miesięcy po późniejszej z dat: zamknięcia zbierania i zakończenia postępowania.</p>
            <div class="petition-field">
              <label for="proceedings">Data zakończenia postępowania</label>
              <input id="proceedings" type="date" [(ngModel)]="proceedingsEndedAt" />
            </div>
            <div class="petition-actions">
              <button mat-flat-button type="button" (click)="saveProceedings()" [disabled]="busy()">Zapisz datę</button>
            </div>
          </div>
        }

        @if (draft(); as d) {
          <h2>Szkic wersji {{ d.version }}</h2>
          <form class="petition-form petition-block" (ngSubmit)="save()">
            <div class="petition-field">
              <label for="title">Tytuł</label>
              <input id="title" name="title" [(ngModel)]="form.title" maxlength="300" />
            </div>
            <div class="petition-field">
              <label for="summary">Krótki opis (na listę petycji)</label>
              <textarea id="summary" name="summary" rows="3" [(ngModel)]="form.summary" maxlength="2000"></textarea>
            </div>
            <div class="petition-field">
              <span class="petition-legend">Treść i uzasadnienie</span>
              <app-rich-text-editor [value]="form.content" (valueChange)="form.content = $event" />
            </div>

            <fieldset>
              <legend class="petition-legend">Adresaci</legend>
              @for (recipient of form.recipients; track $index; let i = $index) {
                <div class="petition-card">
                  <div class="petition-form-row">
                    <div class="petition-field">
                      <label [for]="'r-name-' + i">Nazwa</label>
                      <input [id]="'r-name-' + i" [name]="'r-name-' + i" [(ngModel)]="recipient.name" maxlength="300" />
                    </div>
                    <div class="petition-field">
                      <label [for]="'r-www-' + i">Strona internetowa</label>
                      <input [id]="'r-www-' + i" [name]="'r-www-' + i" [(ngModel)]="recipient.websiteUrl" maxlength="500" placeholder="https://" />
                    </div>
                  </div>
                  <div class="petition-form-row">
                    <div class="petition-field">
                      <label [for]="'r-desc-' + i">Opis</label>
                      <input [id]="'r-desc-' + i" [name]="'r-desc-' + i" [(ngModel)]="recipient.description" maxlength="2000" />
                    </div>
                    <div class="petition-field">
                      <label [for]="'r-addr-' + i">Adres</label>
                      <input [id]="'r-addr-' + i" [name]="'r-addr-' + i" [(ngModel)]="recipient.address" maxlength="500" />
                    </div>
                  </div>
                  <div><button mat-button type="button" (click)="removeRecipient(i)">Usuń adresata</button></div>
                </div>
              }
              <button mat-stroked-button type="button" (click)="addRecipient()">Dodaj adresata</button>
            </fieldset>

            <div class="petition-actions">
              <button mat-flat-button type="submit" [disabled]="busy()">Zapisz szkic</button>
            </div>
          </form>

          <div class="petition-card petition-narrow">
            <h2>Plik PDF</h2>
            <p>{{ d.hasPdf ? 'Plik został przesłany (SHA-256: ' + d.pdfHash + ').' : 'Nie przesłano jeszcze pliku.' }}</p>
            <div class="petition-field">
              <label for="pdf">Wybierz plik PDF (do 20 MB)</label>
              <input id="pdf" type="file" accept="application/pdf" (change)="uploadPdf($event)" [disabled]="busy()" />
            </div>
          </div>

          <div class="petition-card petition-narrow">
            <h2>Publikacja</h2>
            <p>Publikacja zamraża tytuł, opis, treść, adresatów i PDF tej wersji. Późniejsza korekta wymaga nowej wersji, a deklaracje złożone pod poprzednią wersją nie są do niej doliczane.</p>
            <label class="petition-check">
              <input type="checkbox" [(ngModel)]="pdfConfirmed" />
              <span>Potwierdzam, że plik PDF jest zgodny z treścią petycji na stronie.</span>
            </label>
            <div class="petition-actions">
              <button mat-flat-button type="button" (click)="publish()" [disabled]="busy() || !pdfConfirmed || !d.hasPdf">Opublikuj wersję {{ d.version }}</button>
            </div>
          </div>
        }

        <div class="petition-card petition-narrow">
          <h2>Przyciski na stronie petycji</h2>
          <p class="petition-small">
            Zmiana działa od razu i nie tworzy nowej wersji petycji. Puste pole oznacza standardowy napis.
          </p>
          <div class="petition-form-row">
            <div class="petition-field">
              <label for="btn-sign">Przycisk podpisu</label>
              <input id="btn-sign" [(ngModel)]="buttons.sign" maxlength="60" placeholder="Podpisz petycję" />
            </div>
            <div class="petition-field">
              <label for="btn-download">Przycisk pobierania PDF</label>
              <input id="btn-download" [(ngModel)]="buttons.download" maxlength="60" placeholder="Pobierz PDF" />
            </div>
          </div>
          <div class="petition-field">
            <label for="btn-withdraw">Link wycofania poparcia</label>
            <input id="btn-withdraw" [(ngModel)]="buttons.withdraw" maxlength="60" placeholder="Wycofaj poparcie" />
          </div>

          <p class="petition-legend">Dodatkowe przyciski pod treścią (najwyżej 5)</p>
          @for (link of buttons.links; track $index; let i = $index) {
            <div class="petition-form-row">
              <div class="petition-field">
                <label [for]="'link-label-' + i">Napis</label>
                <input [id]="'link-label-' + i" [(ngModel)]="link.label" maxlength="60" />
              </div>
              <div class="petition-field">
                <label [for]="'link-url-' + i">Adres (np. /fundacja albo https://…)</label>
                <input [id]="'link-url-' + i" [(ngModel)]="link.url" maxlength="300" />
              </div>
            </div>
            <div><button mat-button type="button" (click)="removeLink(i)">Usuń przycisk</button></div>
          }
          <div class="petition-actions is-plain">
            @if (buttons.links.length < 5) {
              <button mat-stroked-button type="button" (click)="addLink()">Dodaj przycisk</button>
            }
            <button mat-flat-button type="button" (click)="saveButtons()" [disabled]="busy()">Zapisz przyciski</button>
          </div>
        </div>

        <div class="petition-separator" aria-hidden="true"></div>
        <app-admin-petition-documents [petitionId]="p.id" />
        <div class="petition-separator" aria-hidden="true"></div>

        @if (published().length) {
          <h2>Opublikowane wersje</h2>
          <ul class="petition-list">
            @for (version of published(); track version.id) {
              <li class="petition-card">
                <h3>Wersja {{ version.version }}: {{ version.title }}</h3>
                <p class="petition-meta">
                  <span>opublikowano {{ version.publishedAt | date: 'medium' }}</span>
                  @if (version.id === p.currentVersionId) { <span class="petition-status is-active">aktualna</span> }
                </p>
                <p class="petition-meta"><span>skrót treści: {{ version.contentHash }}</span></p>
                <p class="petition-meta"><span>skrót PDF: {{ version.pdfHash }}</span></p>
                @if (statsFor(version.id); as s) {
                  <p class="petition-meta">
                    <span>potwierdzone: <strong>{{ s.statuses.CONFIRMED }}</strong></span>
                    <span>oczekujące: {{ s.statuses.PENDING }}</span>
                    <span>wygasłe: {{ s.statuses.EXPIRED }}</span>
                    <span>wycofane: {{ s.statuses.WITHDRAWN }}</span>
                  </p>
                }
              </li>
            }
          </ul>
        }
      </section>
    } @else {
      <section class="content-band page-content">
        <p [class.petition-alert]="error()" [class.is-error]="error()" role="status">{{ error() || '…' }}</p>
      </section>
    }
  `,
})
export class AdminPetitionEditPage {
  private readonly api = inject(PetitionsApiService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly statusLabel: Record<string, string> = { DRAFT: 'Szkic', ACTIVE: 'Aktywna', CLOSED: 'Zamknięta', ARCHIVED: 'Archiwum' };
  protected readonly petition = signal<AdminPetition | null>(null);
  protected readonly stats = signal<AdminPetitionStats | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly draft = computed(() => this.petition()?.versions.find((v) => !v.publishedAt) ?? null);
  protected readonly published = computed(() => this.petition()?.versions.filter((v) => v.publishedAt) ?? []);

  protected form: { title: string; summary: string; content: string; recipients: AdminRecipient[] } = { title: '', summary: '', content: '', recipients: [] };
  protected pdfConfirmed = false;
  protected proceedingsEndedAt = '';
  protected buttons: { sign: string; download: string; withdraw: string; links: { label: string; url: string }[] } = {
    sign: '',
    download: '',
    withdraw: '',
    links: [],
  };
  protected readonly currentTitle = computed(() => {
    const petition = this.petition();
    return petition?.versions.find((v) => v.id === petition.currentVersionId)?.title ?? '';
  });

  protected addLink(): void {
    this.buttons.links = [...this.buttons.links, { label: '', url: '' }];
  }

  protected removeLink(index: number): void {
    this.buttons.links = this.buttons.links.filter((_, i) => i !== index);
  }

  protected saveButtons(): void {
    const text = (value: string) => value.trim() || null;
    this.run(
      this.api.adminUpdate(this.id, {
        buttons: {
          sign: text(this.buttons.sign),
          download: text(this.buttons.download),
          withdraw: text(this.buttons.withdraw),
          links: this.buttons.links
            .map((link) => ({ label: link.label.trim(), url: link.url.trim() }))
            .filter((link) => link.label || link.url),
        },
      }),
      'Zapisano przyciski.',
    );
  }

  constructor() {
    this.api.adminGet(this.id).subscribe({
      next: (petition) => this.apply(petition),
      error: (error) => this.error.set(adminPetitionError(petitionErrorCode(error))),
    });
  }

  protected statsFor(versionId: number) {
    return this.stats()?.versions.find((v) => v.id === versionId) ?? null;
  }

  protected addRecipient(): void {
    this.form.recipients = [...this.form.recipients, { name: '', description: null, address: null, websiteUrl: null }];
  }

  protected removeRecipient(index: number): void {
    this.form.recipients = this.form.recipients.filter((_, i) => i !== index);
  }

  protected save(): void {
    const draft = this.draft();
    if (draft) this.run(this.api.adminUpdateVersion(this.id, draft.id, this.payload()), 'Zapisano szkic.');
  }

  protected uploadPdf(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const draft = this.draft();
    if (!file || !draft) return;
    this.run(this.api.adminUploadPdf(this.id, draft.id, file), 'Przesłano plik PDF.', () => (input.value = ''));
  }

  protected async publish(): Promise<void> {
    const draft = this.draft();
    if (!draft) return;
    const ok = await firstValueFrom(this.confirmation.confirm({
      title: `Opublikować wersję ${draft.version}?`,
      message: 'Po publikacji treści, adresatów i pliku PDF tej wersji nie można już zmienić.',
      confirmLabel: 'Opublikuj',
    }));
    if (!ok) return;
    // Save the latest edits first, then publish exactly what was saved.
    this.busy.set(true);
    this.api.adminUpdateVersion(this.id, draft.id, this.payload()).subscribe({
      next: () => this.run(this.api.adminPublish(this.id, draft.id), 'Opublikowano wersję petycji.'),
      error: (error) => this.fail(error),
    });
  }

  protected newVersion(): void {
    this.run(this.api.adminCreateVersion(this.id), 'Utworzono szkic nowej wersji.');
  }

  protected async close(): Promise<void> {
    const ok = await firstValueFrom(this.confirmation.confirm({
      title: 'Zakończyć zbieranie poparcia?',
      message: 'Formularz przestanie przyjmować nowe deklaracje. Wycofanie poparcia nadal będzie możliwe.',
      confirmLabel: 'Zakończ',
    }));
    if (ok) this.run(this.api.adminClose(this.id), 'Zakończono zbieranie poparcia.');
  }

  protected archive(): void {
    this.run(this.api.adminArchive(this.id), 'Zarchiwizowano petycję.');
  }

  protected saveProceedings(): void {
    const value = this.proceedingsEndedAt ? new Date(`${this.proceedingsEndedAt}T00:00:00Z`).toISOString() : null;
    this.run(this.api.adminUpdate(this.id, { proceedingsEndedAt: value }), 'Zapisano datę zakończenia postępowania.');
  }

  protected exportCsv(): void {
    this.busy.set(true);
    this.api.adminExport(this.id).subscribe({
      next: (blob) => {
        this.busy.set(false);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `petycja-${this.petition()?.slug ?? this.id}-raport.csv`;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: (error) => this.fail(error),
    });
  }

  private payload() {
    return {
      title: this.form.title,
      summary: this.form.summary,
      content: this.form.content,
      recipients: this.form.recipients.map((r) => ({
        name: r.name?.trim() ?? '',
        description: r.description?.trim() || null,
        address: r.address?.trim() || null,
        websiteUrl: r.websiteUrl?.trim() || null,
      })),
    };
  }

  private run(request: Observable<AdminPetition>, success: string, after?: () => void): void {
    this.busy.set(true);
    request.subscribe({
      next: (petition) => {
        this.busy.set(false);
        this.apply(petition);
        this.notifications.success(success);
        after?.();
      },
      error: (error) => {
        this.fail(error);
        after?.();
      },
    });
  }

  private fail(error: unknown): void {
    this.busy.set(false);
    this.notifications.error(adminPetitionError(petitionErrorCode(error), petitionErrorFields(error)));
  }

  private apply(petition: AdminPetition): void {
    this.petition.set(petition);
    const draft: AdminPetitionVersion | undefined = petition.versions.find((v) => !v.publishedAt);
    if (draft) {
      this.form = {
        title: draft.title,
        summary: draft.summary,
        content: draft.content,
        recipients: draft.recipients.map(({ name, description, address, websiteUrl }) => ({ name, description, address, websiteUrl })),
      };
    }
    this.pdfConfirmed = false;
    this.proceedingsEndedAt = petition.proceedingsEndedAt?.slice(0, 10) ?? '';
    this.buttons = {
      sign: petition.buttons?.sign ?? '',
      download: petition.buttons?.download ?? '',
      withdraw: petition.buttons?.withdraw ?? '',
      links: (petition.buttons?.links ?? []).map((link) => ({ ...link })),
    };
    if (petition.status !== 'DRAFT') {
      this.api.adminStats(this.id).subscribe({ next: (stats) => this.stats.set(stats), error: () => undefined });
    }
  }
}
