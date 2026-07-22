import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { SessionUser, UserScope } from '@krolicza-nora/auth';

const AUTH_STORAGE_KEY = 'krolicza-nora-session';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal<SessionUser | null>(this.readSession());

  readonly user = this.session.asReadonly();
  readonly isLoggedIn = computed(() => Boolean(this.session()));
  readonly isAdmin = computed(() => this.session()?.role === 'admin');
  readonly hasScope = (scope: UserScope) => computed(() => this.session()?.scopes?.includes(scope) ?? false);

  login(username: string, password: string) {
    return this.http.post<SessionUser>('/api/auth/login', { username, password }).pipe(
      tap((user) => {
        this.setSession(user);
      }),
    );
  }

  register(username: string, email: string, password: string) {
    return this.http.post<{ id: string; username: string; email: string; requiresEmailConfirmation: boolean; confirmationToken?: string }>(
      '/api/auth/register',
      { username, email, password },
    );
  }

  forgotPassword(email: string) {
    return this.http.post<{ message: string }>('/api/auth/forgot-password', { email });
  }

  resetPassword(token: string, password: string) {
    return this.http.post<{ message: string }>('/api/auth/reset-password', { token, password });
  }

  updateProfile(profile: {
    username?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    city?: string;
  }) {
    return this.http.put<SessionUser>('/api/auth/me', profile, {
      params: { username: this.session()?.username ?? '' },
    }).pipe(tap((user) => this.setSession({ ...user, token: user.token ?? this.session()?.token })));
  }

  logout(): void {
    this.session.set(null);
    this.storage?.removeItem(AUTH_STORAGE_KEY);
    void this.router.navigate(['/konto']);
  }

  private readSession(): SessionUser | null {
    try {
      const rawSession = this.storage?.getItem(AUTH_STORAGE_KEY);
      return rawSession ? (JSON.parse(rawSession) as SessionUser) : null;
    } catch {
      this.storage?.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
  }

  private setSession(user: SessionUser): void {
    this.session.set(user);
    this.storage?.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  }

  private get storage(): Storage | null {
    return typeof localStorage === 'undefined' ? null : localStorage;
  }
}
