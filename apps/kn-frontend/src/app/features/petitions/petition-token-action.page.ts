import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { PetitionsApiService, petitionErrorCode } from './petitions-api.service';
import { PetitionTextsService, takeFragmentToken } from './petitions.texts';

type Mode = 'confirm' | 'withdraw';

/**
 * Landing pages for links from e-mails: /petycje/:slug/potwierdz and /petycje/:slug/wycofaj.
 * Opening the link never changes anything (mail scanners prefetch links);
 * the person has to press the button, which sends the token in a POST.
 * Without a token, /wycofaj shows the form that requests a withdrawal link.
 */
@Component({
  selector: 'app-petition-token-action-page',
  imports: [FormsModule, MatButtonModule, RouterLink],
  styleUrl: './petitions.css',
  template: `
    <section class="content-band page-heading" aria-labelledby="action-title">
      <p class="eyebrow"><a [routerLink]="['/petycje', slug]">{{ t().backToPetition }}</a></p>
      <h1 id="action-title">{{ heading() }}</h1>
      <div class="content-title-separator" aria-hidden="true"></div>
    </section>

    <section class="content-band page-content petition-narrow">
      @if (done()) {
        <p class="petition-alert is-success" role="status">{{ done() }}</p>
        <p><a [routerLink]="['/petycje', slug]">{{ t().backToPetition }}</a></p>
      } @else if (token) {
        <p>{{ mode === 'confirm' ? t().confirmBody : t().withdrawConfirmBody }}</p>
        @if (error()) { <p class="petition-alert is-error" role="alert">{{ error() }}</p> }
        <div class="petition-actions">
          <button mat-flat-button type="button" (click)="run()" [disabled]="busy()">
            {{ mode === 'confirm' ? t().confirmButton : t().withdrawConfirmButton }}
          </button>
        </div>
      } @else if (mode === 'confirm') {
        <p class="petition-alert is-error" role="alert">{{ t().missingToken }}</p>
      } @else {
        <p>{{ t().withdrawRequestBody }}</p>
        <form class="petition-form" (ngSubmit)="requestWithdrawal()">
          <div class="petition-field">
            <label for="withdraw-email">{{ t().email }}</label>
            <input id="withdraw-email" name="email" type="email" autocomplete="email" maxlength="254" required [(ngModel)]="email" />
          </div>
          @if (error()) { <p class="petition-alert is-error" role="alert">{{ error() }}</p> }
          <div class="petition-actions">
            <button mat-flat-button type="submit" [disabled]="busy() || !email.trim()">{{ t().withdrawRequestButton }}</button>
          </div>
        </form>
      }
    </section>
  `,
})
export class PetitionTokenActionPage {
  private readonly api = inject(PetitionsApiService);
  private readonly texts = inject(PetitionTextsService);
  private readonly route = inject(ActivatedRoute);
  protected readonly t = this.texts.t;

  protected readonly mode: Mode = this.route.snapshot.data['mode'] === 'withdraw' ? 'withdraw' : 'confirm';
  protected readonly slug = this.route.snapshot.paramMap.get('slug') ?? '';
  // Read once and removed from the address bar so it does not linger in history or screenshots.
  protected readonly token = takeFragmentToken();
  protected email = '';

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly done = signal('');
  protected readonly heading = computed(() => (this.mode === 'confirm' ? this.t().confirmTitle : this.t().withdrawTitle));

  constructor() {
    inject(Title).setTitle(`${this.heading()} | Królicza Nora`);
  }

  protected run(): void {
    if (!this.token) return;
    const request: Observable<unknown> = this.mode === 'confirm' ? this.api.confirm(this.token) : this.api.withdraw(this.token);
    this.call(request, this.mode === 'confirm' ? this.t().confirmed : this.t().withdrawn);
  }

  protected requestWithdrawal(): void {
    this.call(this.api.requestWithdrawal(this.slug, this.email.trim()), this.t().withdrawRequested);
  }

  private call(request: Observable<unknown>, success: string): void {
    this.busy.set(true);
    this.error.set('');
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.done.set(success);
      },
      error: (error) => {
        this.busy.set(false);
        this.error.set(this.texts.error(petitionErrorCode(error)));
      },
    });
  }
}
