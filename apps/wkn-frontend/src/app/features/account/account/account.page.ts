import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthStore } from '../../../core/auth.store';
import { APP_VARIANT } from '../../../core/app-variant';
import { AccountDialogComponent } from './account-dialog.component';

@Component({
  selector: 'app-account-page',
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule],
  templateUrl: './account.page.html',
})
export class AccountPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  protected readonly auth = inject(AuthStore);
  protected readonly variant = inject(APP_VARIANT);

  protected readonly username = signal('');
  protected readonly password = signal('');
  protected readonly status = signal('');
  protected readonly showPassword = signal(false);
  protected readonly redirectPath = computed(() => this.route.snapshot.queryParamMap.get('redirect') ?? '/');

  protected login(): void {
    this.status.set('Logowanie...');
    this.auth.login(this.username(), this.password()).subscribe({
      next: (user) => {
        this.status.set(`Zalogowano jako ${user.username}.`);
        void this.router.navigateByUrl(this.redirectPath());
      },
      error: () => this.status.set('Nieprawidłowa nazwa użytkownika lub hasło.'),
    });
  }

  protected forgotPassword(): void {
    this.dialog.open(AccountDialogComponent, { data: { mode: 'forgot' }, width: 'min(42rem, calc(100vw - 2rem))', panelClass: 'app-dialog-panel' });
  }
}
