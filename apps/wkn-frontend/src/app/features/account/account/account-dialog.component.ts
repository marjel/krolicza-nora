import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AuthStore } from '../../../core/auth.store';

export interface AccountDialogData { mode?: 'login' | 'register' | 'forgot'; }

@Component({ selector: 'app-account-dialog', imports: [FormsModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule], templateUrl: './account-dialog.component.html', styleUrl: './account-dialog.component.css' })
export class AccountDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<AccountDialogComponent>);
  private readonly data = inject<AccountDialogData | null>(MAT_DIALOG_DATA, { optional: true });
  private readonly auth = inject(AuthStore);
  protected readonly mode = signal<'login' | 'register' | 'forgot'>(this.data?.mode ?? 'login');
  protected readonly loginUsername = signal(''); protected readonly loginPassword = signal('');
  protected readonly registerUsername = signal(''); protected readonly registerEmail = signal(''); protected readonly registerPassword = signal('');
  protected readonly resetEmail = signal(''); protected readonly status = signal('');
  protected readonly showLoginPassword = signal(false); protected readonly showRegisterPassword = signal(false);
  protected showLogin() { this.mode.set('login'); this.status.set(''); }
  protected showRegister() { this.mode.set('register'); this.status.set(''); }
  protected showForgot() { this.mode.set('forgot'); this.status.set(''); }
  protected clearLogin() { this.loginUsername.set(''); this.loginPassword.set(''); this.status.set(''); }
  protected clearRegister() { this.registerUsername.set(''); this.registerEmail.set(''); this.registerPassword.set(''); this.status.set(''); }
  protected login() { this.status.set('Logowanie...'); this.auth.login(this.loginUsername(), this.loginPassword()).subscribe({ next: () => this.dialogRef.close(true), error: e => this.status.set(this.errorMessage(e, 'Nieprawidłowa nazwa użytkownika, e-mail lub hasło.')) }); }
  protected register() { this.status.set('Rejestracja...'); this.auth.register(this.registerUsername(), this.registerEmail(), this.registerPassword()).subscribe({ next: () => { this.status.set('Konto utworzone. Sprawdź e-mail i potwierdź rejestrację.'); this.mode.set('login'); }, error: e => this.status.set(this.errorMessage(e, 'Nie udało się zarejestrować konta.')) }); }
  protected forgotPassword() { this.status.set('Wysyłanie linku...'); this.auth.forgotPassword(this.resetEmail()).subscribe({ next: r => this.status.set(r.message), error: e => this.status.set(this.errorMessage(e, 'Nie udało się wysłać linku.')) }); }
  private errorMessage(error: unknown, fallback: string) { if (error instanceof HttpErrorResponse) { const message = (error.error as { message?: string | string[] } | undefined)?.message; return Array.isArray(message) ? message.join(' ') : message || fallback; } return fallback; }
}
