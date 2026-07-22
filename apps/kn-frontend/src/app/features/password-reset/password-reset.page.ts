import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth.store';

@Component({ selector: 'app-password-reset-page', imports: [FormsModule, MatFormFieldModule, MatIconModule, MatInputModule, RouterLink], templateUrl: './password-reset.page.html', styleUrl: './password-reset.page.css' })
export class PasswordResetPage {
  private readonly auth = inject(AuthStore); private readonly route = inject(ActivatedRoute);
  protected readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';
  protected readonly password = signal(''); protected readonly confirmation = signal(''); protected readonly visible = signal(false); protected readonly status = signal(''); protected readonly done = signal(false);
  protected submit() { if (this.password() !== this.confirmation()) { this.status.set('Hasła nie są takie same.'); return; } this.status.set('Zapisywanie...'); this.auth.resetPassword(this.token, this.password()).subscribe({ next:r=>{this.done.set(true);this.status.set(r.message);}, error:e=>this.status.set(this.errorMessage(e)) }); }
  private errorMessage(error: unknown) { if (error instanceof HttpErrorResponse) { const m=(error.error as {message?:string|string[]}|undefined)?.message; return Array.isArray(m)?m.join(' '):m||'Nie udało się zmienić hasła.'; } return 'Nie udało się zmienić hasła.'; }
}
