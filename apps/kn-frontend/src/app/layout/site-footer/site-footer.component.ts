import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';

import { PrivacyDialogComponent, PrivacyDialogData } from '../../shared/privacy-dialog/privacy-dialog.component';
import { ShellTextService } from '../shell-text.service';
import { CookieConsentService } from '../../core/cookie-consent.service';
import { LanguageStore } from '../../core/language.store';
import { AuthStore } from '../../core/auth.store';
import { SOCIAL_PAGE_PATH, SiteContactsStore, URGENT_PAGE_PATH } from '../../core/site-contacts.store';
import { ContextCmsEditorService } from '../../features/admin/context-cms-editor/context-cms-editor.service';
import { SocialIconComponent } from '../../shared/social-icon/social-icon.component';

@Component({
  selector: 'app-site-footer',
  imports: [MatIconModule, RouterLink, SocialIconComponent],
  templateUrl: './site-footer.component.html',
  styleUrl: './site-footer.component.css',
})
export class SiteFooterComponent {
  private readonly dialog = inject(MatDialog);
  private readonly language = inject(LanguageStore);
  private readonly router = inject(Router);
  protected readonly cookieConsent = inject(CookieConsentService);
  protected readonly text = inject(ShellTextService).text;
  protected readonly auth = inject(AuthStore);
  protected readonly cmsEditor = inject(ContextCmsEditorService);
  /** Social profiles and urgent contacts come from the CMS (see SiteContactsStore). */
  protected readonly contacts = inject(SiteContactsStore);
  protected readonly socialPagePath = SOCIAL_PAGE_PATH;
  protected readonly urgentPagePath = URGENT_PAGE_PATH;
  protected readonly isAdminRoute = signal(this.router.url.startsWith('/admin'));

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.isAdminRoute.set(event.urlAfterRedirects.startsWith('/admin'));
      }
    });
  }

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
