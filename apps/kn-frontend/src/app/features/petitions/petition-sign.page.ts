import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { PetitionDetailView, PetitionsApiService, petitionErrorCode, petitionErrorFields } from './petitions-api.service';
import { PetitionTextsService } from './petitions.texts';

const COUNTRIES = ['PL', 'DE', 'CZ', 'SK', 'LT', 'UA', 'GB', 'IE', 'NL', 'BE', 'FR', 'ES', 'IT', 'AT', 'SE', 'NO', 'DK', 'FI', 'US', 'CA'];

@Component({
  selector: 'app-petition-sign-page',
  imports: [MatButtonModule, ReactiveFormsModule, RouterLink],
  styleUrl: './petitions.css',
  template: `
    <section class="content-band page-heading" aria-labelledby="sign-title">
      @if (petition(); as p) {
        <p class="eyebrow"><a [routerLink]="['/petycje', p.slug]">{{ t().backToPetition }}</a></p>
      }
      <h1 id="sign-title">{{ t().signTitle }}</h1>
      <div class="content-title-separator" aria-hidden="true"></div>
    </section>

    <section class="content-band page-content petition-narrow">
      @if (petition(); as p) {
        <h2>{{ p.title }}</h2>

        @if (sent()) {
          <div class="petition-alert is-success" role="status">
            <p><strong>{{ t().afterSubmitTitle }}</strong></p>
            <p>{{ t().afterSubmitBody }}</p>
          </div>
          <div class="petition-actions">
            <button mat-stroked-button type="button" (click)="resend()" [disabled]="busy()">{{ t().resend }}</button>
            <a [routerLink]="['/petycje', p.slug]">{{ t().backToPetition }}</a>
          </div>
          @if (info()) { <p role="status">{{ info() }}</p> }
        } @else if (p.status !== 'ACTIVE') {
          <p class="petition-alert" role="status">{{ t().closedInfo }}</p>
        } @else {
          <p>{{ t().signIntro }}</p>

          <form class="petition-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="petition-form-row">
              <div class="petition-field">
                <label for="firstName">{{ t().firstName }} *</label>
                <input id="firstName" formControlName="firstName" autocomplete="given-name" maxlength="100" [attr.aria-invalid]="invalid('firstName')" aria-describedby="firstName-error" />
                @if (invalid('firstName')) { <p class="petition-error-text" id="firstName-error">{{ t().fieldRequired }}</p> }
              </div>
              <div class="petition-field">
                <label for="lastName">{{ t().lastName }} *</label>
                <input id="lastName" formControlName="lastName" autocomplete="family-name" maxlength="100" [attr.aria-invalid]="invalid('lastName')" aria-describedby="lastName-error" />
                @if (invalid('lastName')) { <p class="petition-error-text" id="lastName-error">{{ t().fieldRequired }}</p> }
              </div>
            </div>

            <div class="petition-field">
              <label for="email">{{ t().email }} *</label>
              <input id="email" type="email" formControlName="email" autocomplete="email" maxlength="254" [attr.aria-invalid]="invalid('email')" aria-describedby="email-error" />
              @if (invalid('email')) { <p class="petition-error-text" id="email-error">{{ t().fieldInvalid }}</p> }
            </div>

            <div class="petition-form-row">
              <div class="petition-field">
                <label for="city">{{ t().city }}</label>
                <input id="city" formControlName="city" autocomplete="address-level2" maxlength="120" [attr.aria-invalid]="invalid('city')" />
              </div>
              <div class="petition-field">
                <label for="countryCode">{{ t().country }}</label>
                <select id="countryCode" formControlName="countryCode" [attr.aria-invalid]="invalid('countryCode')">
                  <option value="">{{ t().noCountry }}</option>
                  @for (code of countries; track code) {
                    <option [value]="code">{{ countryName(code) }}</option>
                  }
                </select>
              </div>
            </div>

            <details class="petition-notice">
              <summary>{{ t().showPrivacyNotice }}</summary>
              <h3>{{ t().privacyNoticeTitle }}</h3>
              <p>{{ p.notices.privacyNotice }}</p>
            </details>

            <fieldset>
              <legend class="petition-legend">{{ t().requiredFields }}</legend>
              <label class="petition-check">
                <input type="checkbox" formControlName="supportDeclared" [attr.aria-invalid]="invalid('supportDeclared')" />
                <span>{{ p.notices.supportDeclaration }}</span>
              </label>
              <label class="petition-check">
                <input type="checkbox" formControlName="processingConsent" [attr.aria-invalid]="invalid('processingConsent')" />
                <span>{{ p.notices.processingConsent }} <a href="#" (click)="openNotice($event)">[{{ t().privacyNoticeTitle }}]</a></span>
              </label>
              <label class="petition-check">
                <input type="checkbox" formControlName="adultDeclared" [attr.aria-invalid]="invalid('adultDeclared')" />
                <span>{{ p.notices.adultDeclaration }}</span>
              </label>
              @if (invalid('supportDeclared') || invalid('processingConsent') || invalid('adultDeclared')) {
                <p class="petition-error-text">{{ t().consentRequired }}</p>
              }
            </fieldset>

            <fieldset>
              <legend class="petition-legend">{{ t().optionalField }}</legend>
              <label class="petition-check">
                <input type="checkbox" formControlName="updatesConsent" />
                <span>{{ p.notices.updatesConsent }}</span>
              </label>
            </fieldset>

            @if (errorMessage()) {
              <p class="petition-alert is-error" role="alert">{{ errorMessage() }}</p>
            }

            <div class="petition-actions">
              <button mat-flat-button type="submit" [disabled]="busy()">{{ busy() ? t().sending : t().submit }}</button>
            </div>
          </form>
        }
      } @else {
        <p [class.petition-alert]="loadError()" [class.is-error]="loadError()" role="status">{{ loadError() || '…' }}</p>
      }
    </section>
  `,
})
export class PetitionSignPage {
  private readonly api = inject(PetitionsApiService);
  private readonly texts = inject(PetitionTextsService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly slug = inject(ActivatedRoute).snapshot.paramMap.get('slug') ?? '';
  protected readonly t = this.texts.t;
  protected readonly countries = COUNTRIES;

  protected readonly petition = signal<PetitionDetailView | null>(null);
  protected readonly loadError = signal('');
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly submitted = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly info = signal('');
  private readonly serverInvalid = signal<string[]>([]);

  // Every checkbox starts unticked; consents are separate (docs/petitions/ochrona-danych.md, section 3).
  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    city: ['', [Validators.maxLength(120)]],
    countryCode: [''],
    supportDeclared: [false, Validators.requiredTrue],
    processingConsent: [false, Validators.requiredTrue],
    adultDeclared: [false, Validators.requiredTrue],
    updatesConsent: [false],
  });

  private readonly countryNames = new Intl.DisplayNames(['pl'], { type: 'region' });

  constructor() {
    inject(Title).setTitle(`${this.t().signTitle} | Królicza Nora`);
    this.api.detail(this.slug).subscribe({
      next: (petition) => this.petition.set(petition),
      error: (error) => this.loadError.set(this.texts.error(petitionErrorCode(error))),
    });
  }

  protected countryName(code: string): string {
    return this.countryNames.of(code) ?? code;
  }

  protected invalid(name: string): boolean {
    const control = this.form.get(name);
    return (this.submitted() && !!control?.invalid) || this.serverInvalid().includes(name);
  }

  protected openNotice(event: Event): void {
    event.preventDefault();
    const details = document.querySelector<HTMLDetailsElement>('.petition-notice');
    if (details) {
      details.open = true;
      details.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  protected submit(): void {
    this.submitted.set(true);
    this.serverInvalid.set([]);
    this.errorMessage.set('');
    const petition = this.petition();
    if (!petition || this.form.invalid) {
      this.errorMessage.set(this.texts.error('PETITION_VALIDATION'));
      return;
    }

    const value = this.form.getRawValue();
    this.busy.set(true);
    this.api
      .sign(petition.slug, {
        petitionVersionId: petition.versionId,
        firstName: value.firstName,
        lastName: value.lastName,
        email: value.email,
        ...(value.city.trim() ? { city: value.city } : {}),
        ...(value.countryCode ? { countryCode: value.countryCode } : {}),
        supportDeclared: true,
        processingConsent: true,
        adultDeclared: true,
        privacyNoticeVersion: petition.privacyNoticeVersion,
        updatesConsent: value.updatesConsent,
      })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.sent.set(true);
          window.scrollTo({ top: 0 });
        },
        error: (error) => {
          this.busy.set(false);
          this.serverInvalid.set(petitionErrorFields(error));
          this.errorMessage.set(this.texts.error(petitionErrorCode(error)));
        },
      });
  }

  protected resend(): void {
    const petition = this.petition();
    if (!petition) return;
    this.busy.set(true);
    this.api.resend(petition.slug, this.form.controls.email.value).subscribe({
      next: () => {
        this.busy.set(false);
        this.info.set(this.t().resent);
      },
      error: (error) => {
        this.busy.set(false);
        this.info.set(this.texts.error(petitionErrorCode(error)));
      },
    });
  }
}
