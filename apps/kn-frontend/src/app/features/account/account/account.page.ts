import { afterNextRender, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

import { APP_VARIANT } from '../../../core/app-variant';
import { AuthStore } from '../../../core/auth.store';
import { AccountDialogComponent } from './account-dialog.component';

@Component({
  selector: 'app-account-page',
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule],
  templateUrl: './account.page.html',
})
export class AccountPage {
  private readonly dialog = inject(MatDialog);
  protected readonly auth = inject(AuthStore);
  protected readonly variant = inject(APP_VARIANT);

  protected readonly username = signal('');
  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly phone = signal('');
  protected readonly city = signal('');
  protected readonly status = signal('');
  protected readonly isLoggedIn = computed(() => this.auth.isLoggedIn());

  constructor() {
    afterNextRender(() => {
      if (!this.auth.user()) {
        this.openAccountDialog();
      } else {
        this.fillProfile();
      }
    });
  }

  protected openAccountDialog(): void {
    this.dialog.open(AccountDialogComponent, {
      width: 'min(42rem, calc(100vw - 2rem))',
      maxWidth: 'calc(100vw - 2rem)',
      maxHeight: 'none',
      panelClass: 'app-dialog-panel',
    }).afterClosed().subscribe(() => this.fillProfile());
  }

  protected saveProfile(): void {
    this.status.set('Zapisywanie...');
    this.auth.updateProfile({
      username: this.username(),
      firstName: this.firstName(),
      lastName: this.lastName(),
      phone: this.phone(),
      city: this.city(),
    }).subscribe({
      next: () => this.status.set('Dane konta zostały zapisane.'),
      error: () => this.status.set('Nie udało się zapisać danych konta.'),
    });
  }

  protected logout(): void {
    this.auth.logout();
    this.openAccountDialog();
  }

  private fillProfile(): void {
    const user = this.auth.user();
    if (!user) return;

    this.username.set(user.username);
    this.firstName.set(user.profile?.firstName ?? '');
    this.lastName.set(user.profile?.lastName ?? '');
    this.phone.set(user.profile?.phone ?? '');
    this.city.set(user.profile?.city ?? '');
  }
}
