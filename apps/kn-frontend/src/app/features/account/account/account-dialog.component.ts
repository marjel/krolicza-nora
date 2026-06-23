import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTabsModule } from '@angular/material/tabs';

import { AuthStore } from '../../../core/auth.store';

@Component({
  selector: 'app-account-dialog',
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule, MatTabsModule],
  templateUrl: './account-dialog.component.html',
  styleUrl: './account-dialog.component.css',
})
export class AccountDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<AccountDialogComponent>);
  private readonly auth = inject(AuthStore);

  protected readonly loginUsername = signal('');
  protected readonly loginPassword = signal('');
  protected readonly registerUsername = signal('');
  protected readonly registerEmail = signal('');
  protected readonly registerPassword = signal('');
  protected readonly status = signal('');

  protected login(): void {
    this.status.set('Logowanie...');
    this.auth.login(this.loginUsername(), this.loginPassword()).subscribe({
      next: () => this.dialogRef.close(true),
      error: () => this.status.set('Nieprawidłowa nazwa użytkownika lub hasło.'),
    });
  }

  protected register(): void {
    this.status.set('Rejestracja...');
    this.auth.register(this.registerUsername(), this.registerEmail(), this.registerPassword()).subscribe({
      next: (result) => {
        const devHint = result.confirmationToken ? ` Token dev: ${result.confirmationToken}` : '';
        this.status.set(`Konto utworzone. Potwierdź rejestrację mailem.${devHint}`);
      },
      error: () => this.status.set('Nie udało się zarejestrować konta. Sprawdź dane.'),
    });
  }
}
