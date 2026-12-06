import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';

import { ConfirmationService } from '../../../core/confirmation.service';
import { NotificationService } from '../../../core/notification.service';
import { AdminPetitionSummary, PetitionsApiService, petitionErrorCode } from '../petitions-api.service';
import { adminPetitionError } from './admin-petition-errors';

@Component({
  selector: 'app-admin-petitions-page',
  imports: [DatePipe, DecimalPipe, FormsModule, MatButtonModule, RouterLink],
  styleUrl: '../petitions.css',
  template: `
    <section class="content-band page-heading">
      <p class="eyebrow">Panel administracyjny</p>
      <h1>Petycje</h1>
      <div class="content-title-separator" aria-hidden="true"></div>
    </section>

    <section class="content-band page-content">
      <h2>Nowa petycja</h2>
      <form class="petition-form petition-narrow petition-block" (ngSubmit)="create()">
        <div class="petition-form-row">
          <div class="petition-field">
            <label for="new-title">Tytuł</label>
            <input id="new-title" name="title" [(ngModel)]="title" (ngModelChange)="suggestSlug()" maxlength="300" required />
          </div>
          <div class="petition-field">
            <label for="new-slug">Adres (slug)</label>
            <input id="new-slug" name="slug" [(ngModel)]="slug" (input)="slugEdited = true" maxlength="160" pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
          </div>
        </div>
        <div class="petition-actions">
          <button mat-flat-button type="submit" [disabled]="busy() || !slug || !title">Utwórz szkic</button>
        </div>
      </form>

      <h2>Wszystkie petycje</h2>
      @if (error()) {
        <p class="petition-alert is-error" role="alert">{{ error() }}</p>
      }
      <ul class="petition-list">
        @for (petition of petitions(); track petition.id) {
          <li class="petition-card">
            <h3><a [routerLink]="['/admin/petycje', petition.id]">{{ petition.title }}</a></h3>
            <p class="petition-meta">
              <span class="petition-status" [class.is-active]="petition.status === 'ACTIVE'">{{ statusLabel[petition.status] }}</span>
              <span>/dzialania/petycje/{{ petition.slug }}</span>
              @if (petition.currentVersion) { <span>wersja {{ petition.currentVersion }}</span> }
              <span>potwierdzone: {{ petition.confirmedCount | number }}</span>
              @if (petition.publishedAt) { <span>opublikowano {{ petition.publishedAt | date: 'mediumDate' }}</span> }
            </p>
            <div class="petition-actions" style="margin-top: 0.75rem;">
              <a mat-stroked-button [routerLink]="['/admin/petycje', petition.id]">Edytuj</a>
              @if (petition.status === 'ACTIVE') {
                <button mat-stroked-button type="button" [disabled]="busy()" (click)="closePetition(petition)">
                  Zatrzymaj podpisy
                </button>
              }
              @if (petition.status !== 'ARCHIVED') {
                <button mat-stroked-button type="button" [disabled]="busy()" (click)="archivePetition(petition)">
                  Ukryj (archiwizuj)
                </button>
              }
            </div>
          </li>
        } @empty {
          <li>Brak petycji.</li>
        }
      </ul>
    </section>
  `,
})
export class AdminPetitionsPage {
  private readonly api = inject(PetitionsApiService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly confirm = inject(ConfirmationService);

  protected readonly statusLabel: Record<string, string> = { DRAFT: 'Szkic', ACTIVE: 'Aktywna', CLOSED: 'Zamknięta', ARCHIVED: 'Archiwum' };
  protected readonly petitions = signal<AdminPetitionSummary[]>([]);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected title = '';
  protected slug = '';
  protected slugEdited = false;

  constructor() {
    this.api.adminList().subscribe({
      next: (petitions) => this.petitions.set(petitions),
      error: (error) => this.error.set(adminPetitionError(petitionErrorCode(error))),
    });
  }

  protected suggestSlug(): void {
    if (this.slugEdited && this.slug) return;
    this.slug = this.title
      .toLocaleLowerCase('pl')
      .replace(/ł/g, 'l')
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 160);
  }

  protected create(): void {
    this.slugEdited = true;
    this.busy.set(true);
    this.api.adminCreate(this.slug, { title: this.title, summary: '', content: '', recipients: [] }).subscribe({
      next: (petition) => {
        this.busy.set(false);
        this.notifications.success('Utworzono szkic petycji.');
        void this.router.navigate(['/admin/petycje', petition.id]);
      },
      error: (error) => {
        this.busy.set(false);
        this.notifications.error(adminPetitionError(petitionErrorCode(error)));
      },
    });
  }

  protected closePetition(petition: AdminPetitionSummary): void {
    this.confirm.confirm({
      title: 'Zatrzymać zbieranie podpisów?',
      message: `Petycja „${petition.title}” zostanie zamknięta — nie będzie można składać nowych podpisów, ale pozostanie widoczna z końcowym licznikiem.`,
    }).subscribe((ok) => {
      if (!ok) return;
      this.busy.set(true);
      this.api.adminClose(petition.id).subscribe({
        next: () => {
          this.busy.set(false);
          this.petitions.update((list) => list.map((p) => (p.id === petition.id ? { ...p, status: 'CLOSED' } : p)));
          this.notifications.success('Zamknięto zbieranie nowych podpisów.');
        },
        error: (error) => {
          this.busy.set(false);
          this.notifications.error(adminPetitionError(petitionErrorCode(error)));
        },
      });
    });
  }

  protected archivePetition(petition: AdminPetitionSummary): void {
    this.confirm.confirm({
      title: 'Ukryć petycję w archiwum?',
      message: `Petycja „${petition.title}” zostanie ukryta i zarchiwizowana (nie będzie można jej podpisywać).`,
    }).subscribe((ok) => {
      if (!ok) return;
      this.busy.set(true);
      this.api.adminArchive(petition.id).subscribe({
        next: () => {
          this.busy.set(false);
          this.petitions.update((list) => list.map((p) => (p.id === petition.id ? { ...p, status: 'ARCHIVED' } : p)));
          this.notifications.success('Petycja została ukryta (zarchiwizowana).');
        },
        error: (error) => {
          this.busy.set(false);
          this.notifications.error(adminPetitionError(petitionErrorCode(error)));
        },
      });
    });
  }
}
