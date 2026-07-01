import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

import { AuthStore } from '../../../core/auth.store';

export interface AccountDialogData {
  mode?: 'login' | 'register';
}

@Component({
  selector: 'app-account-dialog',
  imports: [FormsModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule],
  templateUrl: './account-dialog.component.html',
  styleUrl: './account-dialog.component.css',
})
export class AccountDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<AccountDialogComponent>);
  private readonly data = inject<AccountDialogData | null>(MAT_DIALOG_DATA, { optional: true });
  private readonly auth = inject(AuthStore);

  protected readonly mode = signal<'login' | 'register'>(this.data?.mode ?? 'login');
  protected readonly loginUsername = signal('');
  protected readonly loginPassword = signal('');
  protected readonly registerUsername = signal('');
  protected readonly registerEmail = signal('');
  protected readonly registerPassword = signal('');
  protected readonly status = signal('');

  protected showLogin(): void {
    this.mode.set('login');
    this.status.set('');
  }

  protected showRegister(): void {
    this.mode.set('register');
    this.status.set('');
  }

  protected clearLogin(): void {
    this.loginUsername.set('');
    this.loginPassword.set('');
    this.status.set('');
  }

  protected clearRegister(): void {
    this.registerUsername.set('');
    this.registerEmail.set('');
    this.registerPassword.set('');
    this.status.set('');
  }

  protected login(): void {
    this.status.set('Logowanie...');
    this.auth.login(this.loginUsername(), this.loginPassword()).subscribe({
      next: () => this.dialogRef.close(true),
      error: (error) => this.status.set(this.errorMessage(error, 'Nieprawidłowa nazwa użytkownika lub hasło.')),
    });
  }

  protected register(): void {
    this.status.set('Rejestracja...');
    this.auth.register(this.registerUsername(), this.registerEmail(), this.registerPassword()).subscribe({
      next: (result) => {
        const devHint = result.confirmationToken ? ` Token dev: ${result.confirmationToken}` : '';
        this.status.set(`Konto utworzone. Wysłaliśmy link potwierdzający na podany adres e-mail.${devHint}`);
        this.mode.set('login');
      },
      error: (error) => this.status.set(this.errorMessage(error, 'Nie udało się zarejestrować konta. Sprawdź dane.')),
    });
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const response = error.error as { message?: string | string[] } | undefined;
      const message = response?.message;
      if (Array.isArray(message)) {
        return message.join(' ');
      }
      return message || fallback;
    }
    return fallback;
  }
}
