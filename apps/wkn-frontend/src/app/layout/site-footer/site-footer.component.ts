import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';

import { ContentApiService } from '../../core/content-api.service';
import { CartDialogService } from '../../core/cart-dialog.service';
import { fallbackNavigation } from '../../core/cms-fallback.data';
import { PrivacyDialogComponent, PrivacyDialogData } from '../../shared/privacy-dialog/privacy-dialog.component';
import { ShellTextService } from '../shell-text.service';
import { APP_VARIANT } from '../../core/app-variant';
import { CookieConsentService } from '../../core/cookie-consent.service';
import { LanguageStore } from '../../core/language.store';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  templateUrl: './site-footer.component.html',
  styleUrl: './site-footer.component.css',
})
export class SiteFooterComponent {
  protected readonly variant = inject(APP_VARIANT);
  private readonly contentApi = inject(ContentApiService);
  private readonly dialog = inject(MatDialog);
  private readonly language = inject(LanguageStore);
  protected readonly cookieConsent = inject(CookieConsentService);
  protected readonly cartDialog = inject(CartDialogService);
  protected readonly text = inject(ShellTextService).text;
  protected readonly navigation = toSignal(this.contentApi.getNavigation(), { initialValue: fallbackNavigation });
  protected readonly mainNavLinks = computed(() => this.navigation().main);
  protected readonly utilityLinks = computed(() => this.navigation().utility.filter((link) => link.path !== '/dostepnosc'));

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
