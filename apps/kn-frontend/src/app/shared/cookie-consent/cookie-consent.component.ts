import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { CookieConsentService } from '../../core/cookie-consent.service';
import { LanguageStore } from '../../core/language.store';
import { PrivacyDialogComponent, PrivacyDialogData } from '../privacy-dialog/privacy-dialog.component';

@Component({
  selector: 'app-cookie-consent',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './cookie-consent.component.html',
  styleUrl: './cookie-consent.component.css',
})
export class CookieConsentComponent {
  private readonly dialog = inject(MatDialog);
  private readonly language = inject(LanguageStore);
  protected readonly consent = inject(CookieConsentService);

  protected openPrivacyPolicy(): void {
    const english = this.language.activeLanguage() === 'en';
    this.dialog.open<PrivacyDialogComponent, PrivacyDialogData>(PrivacyDialogComponent, {
      data: {
        close: english ? 'Close' : 'Zamknij',
        language: english ? 'en' : 'pl',
        title: english ? 'Privacy policy' : 'Polityka prywatno\u015bci',
      },
      width: 'min(58rem, calc(100vw - 2rem))',
      maxHeight: 'calc(100dvh - 2rem)',
      autoFocus: 'first-tabbable',
      restoreFocus: true,
    });
  }
}
