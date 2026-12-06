import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { PetitionDetailView, PetitionsApiService, petitionErrorCode, petitionErrorFields } from './petitions-api.service';
import { PetitionTextsService } from './petitions.texts';

const COUNTRIES = ['PL', 'DE', 'CZ', 'SK', 'LT', 'UA', 'GB', 'IE', 'NL', 'BE', 'FR', 'ES', 'IT', 'AT', 'SE', 'NO', 'DK', 'FI', 'US', 'CA'];

@Component({
  selector: 'app-petition-sign-page',
  imports: [MatCheckboxModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, ReactiveFormsModule, RouterLink],
  styleUrl: './petitions.css',
  template: `
    <section class="content-band page-heading" aria-labelledby="sign-title">
      @if (petition(); as p) {
        <a class="petition-back-link" [routerLink]="['/dzialania/petycje', p.slug]"><mat-icon aria-hidden="true">arrow_back</mat-icon><span>{{ t().backToPetition }}</span></a>
      } @else {
        <a class="petition-back-link" routerLink="/dzialania/petycje"><mat-icon aria-hidden="true">arrow_back</mat-icon><span>{{ t().backToList }}</span></a>
      }
      <h1 id="sign-title">{{ t().signTitle }}</h1>
      <div class="content-title-separator" aria-hidden="true"></div>
    </section>

    <section class="content-band page-content">
      @if (petition(); as p) {
        <div class="petition-layout">
          <div class="petition-main">
            @if (sent()) {
              <div class="petition-alert is-success" role="status">
                <p><strong>{{ t().afterSubmitTitle }}</strong></p>
                <p>{{ t().afterSubmitBody }}</p>
              </div>
              <div class="petition-actions">
                <button class="secondary-action" type="button" (click)="resend()" [disabled]="busy()">
                  <span>{{ t().resend }}</span>
                  <mat-icon aria-hidden="true">refresh</mat-icon>
                </button>
                <a class="secondary-action" [routerLink]="['/dzialania/petycje', p.slug]">
                  <span>{{ t().backToPetition }}</span>
                  <mat-icon aria-hidden="true">chevron_right</mat-icon>
                </a>
              </div>
              @if (info()) { <p class="petition-small" role="status">{{ info() }}</p> }
            } @else if (p.status !== 'ACTIVE') {
              <p class="petition-alert" role="status">{{ t().closedInfo }}</p>
            } @else {
              <p class="petition-lead">{{ t().signIntro }}</p>

              <form class="petition-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
                <div class="petition-form-row">
                  <mat-form-field appearance="outline">
                    <mat-label>{{ t().firstName }}</mat-label>
                    <input matInput formControlName="firstName" autocomplete="given-name" maxlength="100" required />
                    <mat-error>{{ t().fieldRequired }}</mat-error>
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>{{ t().lastName }}</mat-label>
                    <input matInput formControlName="lastName" autocomplete="family-name" maxlength="100" required />
                    <mat-error>{{ t().fieldRequired }}</mat-error>
                  </mat-form-field>
                </div>

                <mat-form-field appearance="outline">
                  <mat-label>{{ t().email }}</mat-label>
                  <input matInput type="email" formControlName="email" autocomplete="email" maxlength="254" required />
                  <mat-error>{{ t().fieldInvalid }}</mat-error>
                </mat-form-field>

                <div class="petition-form-row">
                  <mat-form-field appearance="outline">
                    <mat-label>{{ t().city }}</mat-label>
                    <input matInput formControlName="city" autocomplete="address-level2" maxlength="120" />
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>{{ t().country }}</mat-label>
                    <mat-select formControlName="countryCode">
                      <mat-option value="">{{ t().noCountry }}</mat-option>
                      @for (code of countries; track code) {
                        <mat-option [value]="code">{{ countryName(code) }}</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                </div>

                <details class="petition-notice" #notice>
                  <summary>{{ t().showPrivacyNotice }}</summary>
                  <p>{{ p.notices.privacyNotice }}</p>
                </details>

                <fieldset class="petition-consents">
                  <legend>{{ t().requiredFields }}</legend>
                  <mat-checkbox formControlName="supportDeclared">{{ p.notices.supportDeclaration }}</mat-checkbox>
                  <mat-checkbox formControlName="processingConsent">
                    {{ p.notices.processingConsent }}
                    <a href="#" (click)="openNotice($event, notice)">[{{ t().privacyNoticeTitle }}]</a>
                  </mat-checkbox>
                  <mat-checkbox formControlName="adultDeclared">{{ p.notices.adultDeclaration }}</mat-checkbox>
                  @if (invalid('supportDeclared') || invalid('processingConsent') || invalid('adultDeclared')) {
                    <p class="petition-error-text">{{ t().consentRequired }}</p>
                  }
                </fieldset>

                <fieldset class="petition-consents">
                  <legend>{{ t().optionalField }}</legend>
                  <mat-checkbox formControlName="updatesConsent">{{ p.notices.updatesConsent }}</mat-checkbox>
                </fieldset>

                @if (errorMessage()) {
                  <p class="petition-alert is-error" role="alert">{{ errorMessage() }}</p>
                }

                <div class="petition-actions">
                  <button class="primary-action" type="submit" [disabled]="busy()">
                    <span>{{ busy() ? t().sending : t().submit }}</span>
                    <mat-icon aria-hidden="true">chevron_right</mat-icon>
                  </button>
                </div>
              </form>
            }
          </div>

          <aside class="petition-block petition-aside">
            <p class="petition-status" [class.is-active]="p.status === 'ACTIVE'">{{ t().status[p.status] }}</p>
            <h2>{{ p.title }}</h2>
            <p>{{ p.summary }}</p>
            @if (hasDraft(p)) {
              <p class="petition-small">{{ t().draftNote }}</p>
            }
            <div class="petition-actions is-stacked">
              <a class="secondary-action" [routerLink]="['/dzialania/petycje', p.slug]">
                <span>{{ t().readPetition }}</span>
                <mat-icon aria-hidden="true">chevron_right</mat-icon>
              </a>
              @if (p.pdfUrl) {
                <a class="secondary-action" [href]="p.pdfUrl" download>
                  <span>{{ p.buttons.download || t().downloadPdf }}</span>
                  <mat-icon aria-hidden="true">download</mat-icon>
                </a>
              }
            </div>
          </aside>
        </div>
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

  /** Support concerns the petition's demand, not the wording of an attached draft law. */
  protected hasDraft(petition: PetitionDetailView): boolean {
    return petition.documents.some((document) => document.kind === 'LEGISLATIVE_DRAFT');
  }

  protected countryName(code: string): string {
    return this.countryNames.of(code) ?? code;
  }

  protected invalid(name: string): boolean {
    const control = this.form.get(name);
    return (this.submitted() && !!control?.invalid) || this.serverInvalid().includes(name);
  }

  protected openNotice(event: Event, details: HTMLDetailsElement): void {
    // The link sits inside the checkbox label: do not toggle the consent.
    event.preventDefault();
    event.stopPropagation();
    details.open = true;
    details.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected submit(): void {
    this.submitted.set(true);
    this.serverInvalid.set([]);
    this.errorMessage.set('');
    const petition = this.petition();
    if (!petition || this.form.invalid) {
      this.form.markAllAsTouched();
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
