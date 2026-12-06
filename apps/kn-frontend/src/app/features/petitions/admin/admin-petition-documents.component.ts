import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Observable, firstValueFrom } from 'rxjs';

import { ConfirmationService } from '../../../core/confirmation.service';
import { NotificationService } from '../../../core/notification.service';
import { RichTextEditorComponent } from '../../../shared/rich-text-editor/rich-text-editor.component';
import {
  AdminPetitionDocument,
  AdminPetitionDocumentVersion,
  PetitionDocumentKind,
  PetitionsApiService,
  petitionErrorCode,
  petitionErrorFields,
} from '../petitions-api.service';
import { adminPetitionError } from './admin-petition-errors';

interface DraftForm {
  title: string;
  statusLabel: string;
  content: string;
}

/**
 * "Dokumenty petycji" in the petition editor: legislative draft, justification
 * and other documents. Each document is a tab on the public petition page and
 * has its own versions, independent of the petition version and its signatures.
 */
@Component({
  selector: 'app-admin-petition-documents',
  imports: [DatePipe, FormsModule, MatButtonModule, RichTextEditorComponent],
  styleUrl: '../petitions.css',
  template: `
    <h2>Dokumenty petycji</h2>
    <p class="petition-small">
      Każdy dokument jest osobną zakładką na stronie petycji (np. projekt ustawy, uzasadnienie), z treścią w nurcie strony i PDF-em do pobrania.
      Dokumenty mają własne wersje: publikacja nowej wersji dokumentu nie zmienia wersji petycji i nie zeruje licznika poparcia.
    </p>

    <form class="petition-card petition-narrow" (ngSubmit)="create()">
      <h3>Dodaj dokument</h3>
      <div class="petition-form-row">
        <div class="petition-field">
          <label for="doc-title">Nazwa zakładki</label>
          <input id="doc-title" name="docTitle" [(ngModel)]="newTitle" (ngModelChange)="suggestSlug()" maxlength="300" placeholder="Projekt ustawy" />
        </div>
        <div class="petition-field">
          <label for="doc-slug">Adres (np. projekt-ustawy)</label>
          <input id="doc-slug" name="docSlug" [(ngModel)]="newSlug" (input)="slugEdited = true" maxlength="80" />
        </div>
      </div>
      <div class="petition-form-row">
        <div class="petition-field">
          <label for="doc-kind">Rodzaj</label>
          <select id="doc-kind" name="docKind" [(ngModel)]="newKind">
            @for (kind of kinds; track kind.value) {
              <option [value]="kind.value">{{ kind.label }}</option>
            }
          </select>
        </div>
        <div class="petition-field">
          <label for="doc-status">Status (opcjonalnie)</label>
          <input id="doc-status" name="docStatus" [(ngModel)]="newStatusLabel" maxlength="120" placeholder="wersja robocza" />
        </div>
      </div>
      <div>
        <button mat-flat-button type="submit" [disabled]="busy() || !newTitle.trim() || !newSlug.trim()">Dodaj dokument</button>
      </div>
    </form>

    <ul class="petition-list">
      @for (document of documents(); track document.id; let first = $first; let last = $last) {
        <li class="petition-card">
          <div class="petition-section-head">
            <h3>{{ document.versions[0]?.title || document.slug }}</h3>
            <div class="petition-actions is-plain">
              <button mat-button type="button" (click)="move(document, -1)" [disabled]="busy() || first" aria-label="Przesuń wyżej">↑</button>
              <button mat-button type="button" (click)="move(document, 1)" [disabled]="busy() || last" aria-label="Przesuń niżej">↓</button>
              @if (!isPublished(document)) {
                <button mat-button type="button" (click)="remove(document)" [disabled]="busy()">Usuń</button>
              }
            </div>
          </div>
          <p class="petition-meta">
            <span>{{ kindLabel(document.kind) }}</span>
            <span>adres: …/{{ document.slug }}</span>
            @if (published(document); as current) {
              <span class="petition-status is-active">opublikowana wersja {{ current.version }} ({{ current.publishedAt | date: 'mediumDate' }})</span>
            } @else {
              <span class="petition-status">nieopublikowany</span>
            }
          </p>

          <div class="petition-form-row">
            <div class="petition-field">
              <label [for]="'d-label-' + document.id">Nazwa zakładki na stronie (bez nowej wersji)</label>
              <input
                [id]="'d-label-' + document.id"
                [name]="'d-label-' + document.id"
                [(ngModel)]="labels[document.id]"
                maxlength="80"
                [placeholder]="published(document)?.title || document.versions[0]?.title || ''"
              />
            </div>
            <div class="petition-actions is-plain">
              <button mat-stroked-button type="button" (click)="saveLabel(document)" [disabled]="busy()">Zapisz nazwę</button>
            </div>
          </div>

          @if (draft(document); as d) {
            <div class="petition-form">
              <p class="petition-legend">Szkic wersji {{ d.version }}</p>
              <div class="petition-form-row">
                <div class="petition-field">
                  <label [for]="'d-title-' + document.id">Tytuł (nazwa zakładki)</label>
                  <input [id]="'d-title-' + document.id" [name]="'d-title-' + document.id" [(ngModel)]="form(document, d).title" maxlength="300" />
                </div>
                <div class="petition-field">
                  <label [for]="'d-status-' + document.id">Status</label>
                  <input [id]="'d-status-' + document.id" [name]="'d-status-' + document.id" [(ngModel)]="form(document, d).statusLabel" maxlength="120" placeholder="wersja robocza" />
                </div>
              </div>
              <div class="petition-field">
                <span class="petition-legend">Treść (wyświetlana na stronie)</span>
                <app-rich-text-editor [value]="form(document, d).content" (valueChange)="form(document, d).content = $event" />
              </div>
              <div>
                <button mat-stroked-button type="button" (click)="save(document, d)" [disabled]="busy()">Zapisz szkic</button>
              </div>
              <div class="petition-field">
                <label [for]="'d-pdf-' + document.id">
                  PDF (do 20 MB) — {{ d.hasPdf ? 'przesłano, SHA-256: ' + d.pdfHash : 'jeszcze nie przesłano' }}
                </label>
                <input [id]="'d-pdf-' + document.id" type="file" accept="application/pdf" (change)="uploadPdf($event, document, d)" [disabled]="busy()" />
              </div>
              <div>
                <button mat-flat-button type="button" (click)="publish(document, d)" [disabled]="busy() || !d.hasPdf">Opublikuj wersję {{ d.version }}</button>
              </div>
            </div>
          } @else {
            <div>
              <button mat-stroked-button type="button" (click)="newVersion(document)" [disabled]="busy()">Nowa wersja dokumentu</button>
            </div>
          }

          @if (publishedVersions(document).length > 1) {
            <p class="petition-small">
              Historia:
              @for (version of publishedVersions(document); track version.id; let lastVersion = $last) {
                wersja {{ version.version }} ({{ version.publishedAt | date: 'shortDate' }}){{ lastVersion ? '' : ', ' }}
              }
            </p>
          }
        </li>
      } @empty {
        <li class="petition-small">Brak dokumentów. Petycja wyświetla się bez zakładek.</li>
      }
    </ul>
  `,
})
export class AdminPetitionDocumentsComponent implements OnInit {
  private readonly api = inject(PetitionsApiService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmation = inject(ConfirmationService);

  readonly petitionId = input.required<number>();

  protected readonly kinds: { value: PetitionDocumentKind; label: string }[] = [
    { value: 'LEGISLATIVE_DRAFT', label: 'Projekt ustawy' },
    { value: 'JUSTIFICATION', label: 'Uzasadnienie' },
    { value: 'OTHER', label: 'Inny dokument' },
  ];
  protected readonly documents = signal<AdminPetitionDocument[]>([]);
  protected readonly busy = signal(false);
  protected newTitle = '';
  protected newSlug = '';
  protected newKind: PetitionDocumentKind = 'LEGISLATIVE_DRAFT';
  protected newStatusLabel = '';
  protected slugEdited = false;
  private readonly forms = new Map<number, DraftForm>();

  ngOnInit(): void {
    this.api.adminDocuments(this.petitionId()).subscribe({
      next: (documents) => this.setDocuments(documents),
      error: (error) => this.fail(error),
    });
  }

  /** Tab names being edited, by document id; empty means "use the title". */
  protected labels: Record<number, string> = {};

  private setDocuments(documents: AdminPetitionDocument[]): void {
    this.documents.set(documents);
    this.labels = Object.fromEntries(documents.map((d) => [d.id, d.label ?? '']));
  }

  protected saveLabel(document: AdminPetitionDocument): void {
    const label = (this.labels[document.id] ?? '').trim() || null;
    this.run(this.api.adminUpdateDocument(this.petitionId(), document.id, { label }), 'Zapisano nazwę zakładki.');
  }

  protected kindLabel(kind: PetitionDocumentKind): string {
    return this.kinds.find((k) => k.value === kind)?.label ?? kind;
  }

  protected draft(document: AdminPetitionDocument): AdminPetitionDocumentVersion | null {
    return document.versions.find((v) => !v.publishedAt) ?? null;
  }

  protected published(document: AdminPetitionDocument): AdminPetitionDocumentVersion | null {
    return document.versions.find((v) => v.publishedAt) ?? null;
  }

  protected publishedVersions(document: AdminPetitionDocument): AdminPetitionDocumentVersion[] {
    return document.versions.filter((v) => v.publishedAt);
  }

  protected isPublished(document: AdminPetitionDocument): boolean {
    return document.versions.some((v) => v.publishedAt);
  }

  /** Editable copy of a draft version, kept until the server returns a new state. */
  protected form(document: AdminPetitionDocument, version: AdminPetitionDocumentVersion): DraftForm {
    let form = this.forms.get(version.id);
    if (!form) {
      form = { title: version.title, statusLabel: version.statusLabel ?? '', content: version.content };
      this.forms.set(version.id, form);
    }
    return form;
  }

  protected suggestSlug(): void {
    if (this.slugEdited && this.newSlug) return;
    this.newSlug = this.newTitle
      .toLocaleLowerCase('pl')
      .replace(/ł/g, 'l')
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);
  }

  protected create(): void {
    const body = {
      slug: this.newSlug.trim(),
      kind: this.newKind,
      title: this.newTitle.trim(),
      ...(this.newStatusLabel.trim() ? { statusLabel: this.newStatusLabel.trim() } : {}),
    };
    this.run(this.api.adminCreateDocument(this.petitionId(), body), 'Dodano dokument.', () => {
      this.newTitle = '';
      this.newSlug = '';
      this.newStatusLabel = '';
      this.slugEdited = false;
    });
  }

  protected save(document: AdminPetitionDocument, version: AdminPetitionDocumentVersion): void {
    this.run(this.api.adminUpdateDocumentVersion(this.petitionId(), document.id, version.id, this.payload(document, version)), 'Zapisano szkic dokumentu.');
  }

  protected uploadPdf(event: Event, document: AdminPetitionDocument, version: AdminPetitionDocumentVersion): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.run(this.api.adminUploadDocumentPdf(this.petitionId(), document.id, version.id, file), 'Przesłano plik PDF.', () => (input.value = ''));
  }

  protected async publish(document: AdminPetitionDocument, version: AdminPetitionDocumentVersion): Promise<void> {
    const ok = await firstValueFrom(
      this.confirmation.confirm({
        title: `Opublikować wersję ${version.version} dokumentu?`,
        message: 'Treść i PDF tej wersji zostaną zamrożone. Wersja petycji i licznik poparcia się nie zmienią.',
        confirmLabel: 'Opublikuj',
      }),
    );
    if (!ok) return;

    // Save the latest edits first, then publish exactly what was saved.
    this.busy.set(true);
    this.api.adminUpdateDocumentVersion(this.petitionId(), document.id, version.id, this.payload(document, version)).subscribe({
      next: () => this.run(this.api.adminPublishDocument(this.petitionId(), document.id, version.id), 'Opublikowano dokument.'),
      error: (error) => this.fail(error),
    });
  }

  protected newVersion(document: AdminPetitionDocument): void {
    this.run(this.api.adminCreateDocumentVersion(this.petitionId(), document.id), 'Utworzono szkic nowej wersji dokumentu.');
  }

  protected async remove(document: AdminPetitionDocument): Promise<void> {
    const ok = await firstValueFrom(
      this.confirmation.confirm({ title: 'Usunąć dokument?', message: 'Dokument nie był publikowany, więc zostanie usunięty w całości.', confirmLabel: 'Usuń' }),
    );
    if (ok) this.run(this.api.adminDeleteDocument(this.petitionId(), document.id), 'Usunięto dokument.');
  }

  /** Swaps the position with the neighbour. */
  protected move(document: AdminPetitionDocument, direction: -1 | 1): void {
    const list = this.documents();
    const index = list.findIndex((d) => d.id === document.id);
    const neighbour = list[index + direction];
    if (!neighbour) return;

    this.busy.set(true);
    this.api.adminUpdateDocument(this.petitionId(), document.id, { position: Math.max(1, neighbour.position) }).subscribe({
      next: () =>
        this.run(this.api.adminUpdateDocument(this.petitionId(), neighbour.id, { position: Math.max(1, document.position) }), 'Zmieniono kolejność.'),
      error: (error) => this.fail(error),
    });
  }

  private payload(document: AdminPetitionDocument, version: AdminPetitionDocumentVersion) {
    const form = this.form(document, version);
    return { title: form.title.trim(), statusLabel: form.statusLabel.trim() || null, content: form.content };
  }

  private run(request: Observable<AdminPetitionDocument[]>, success: string, after?: () => void): void {
    this.busy.set(true);
    request.subscribe({
      next: (documents) => {
        this.busy.set(false);
        this.forms.clear();
        this.setDocuments(documents);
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
}
