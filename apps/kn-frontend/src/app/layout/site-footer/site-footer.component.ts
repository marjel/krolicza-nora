import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';

import { ContentApiService } from '../../core/content-api.service';
import { fallbackNavigation } from '../../core/cms-fallback.data';
import { PrivacyDialogComponent, PrivacyDialogData } from '../../shared/privacy-dialog/privacy-dialog.component';
import { ShellTextService } from '../shell-text.service';
import { AuthStore } from '../../core/auth.store';
import { AccountDialogComponent, AccountDialogData } from '../../features/account/account/account-dialog.component';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  templateUrl: './site-footer.component.html',
  styleUrl: './site-footer.component.css',
})
export class SiteFooterComponent {
  private readonly contentApi = inject(ContentApiService);
  private readonly dialog = inject(MatDialog);
  protected readonly auth = inject(AuthStore);
  protected readonly text = inject(ShellTextService).text;
  protected readonly navigation = toSignal(this.contentApi.getNavigation(), { initialValue: fallbackNavigation });
  protected readonly mainNavLinks = computed(() => this.navigation().main.filter((link) => link.path !== '__search'));
  protected readonly utilityLinks = computed(() => this.navigation().utility.filter((link) => link.path !== '/dostepnosc' && link.path !== '/konto' && link.path !== '__search'));
  protected readonly accountLink = computed(() => this.navigation().utility.find((link) => link.path === '/konto'));

  protected openPrivacyPolicy(): void {
    const text = this.text();
    this.dialog.open<PrivacyDialogComponent, PrivacyDialogData>(PrivacyDialogComponent, {
      data: {
        close: text.close,
        content: text.privacyContent,
        title: text.privacy,
      },
      width: 'min(42rem, calc(100vw - 2rem))',
      autoFocus: 'first-tabbable',
      restoreFocus: true,
    });
  }

  protected openAccountDialog(mode: AccountDialogData['mode'] = 'login'): void {
    this.dialog.open<AccountDialogComponent, AccountDialogData>(AccountDialogComponent, {
      data: { mode },
      width: 'min(42rem, calc(100vw - 2rem))',
      maxWidth: 'calc(100vw - 2rem)',
      maxHeight: 'none',
      panelClass: 'app-dialog-panel',
    });
  }
}
