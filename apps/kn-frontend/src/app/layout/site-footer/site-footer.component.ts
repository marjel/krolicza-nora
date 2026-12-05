import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';

import { PrivacyDialogComponent, PrivacyDialogData } from '../../shared/privacy-dialog/privacy-dialog.component';
import { ShellTextService } from '../shell-text.service';
import { CookieConsentService } from '../../core/cookie-consent.service';
import { LanguageStore } from '../../core/language.store';

@Component({
  selector: 'app-site-footer',
  imports: [MatIconModule, RouterLink],
  templateUrl: './site-footer.component.html',
  styleUrl: './site-footer.component.css',
})
export class SiteFooterComponent {
  private readonly dialog = inject(MatDialog);
  private readonly language = inject(LanguageStore);
  protected readonly cookieConsent = inject(CookieConsentService);
  protected readonly text = inject(ShellTextService).text;

  protected openPrivacyPolicy(): void {
    const text = this.text();
    this.dialog.open<PrivacyDialogComponent, PrivacyDialogData>(PrivacyDialogComponent, {
      data: {
        close: text.close,
        language: this.language.activeLanguage(),
        title: text.privacy,
      },
      width: 'min(58rem, calc(100vw - 2rem))',
      maxHeight: 'calc(100dvh - 2rem)',
      autoFocus: 'first-tabbable',
      restoreFocus: true,
    });
  }
}
