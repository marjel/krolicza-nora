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
  readonly hasAnyScope = (scopes: UserScope[]) =>
    computed(() => this.isAdmin() || scopes.some((scope) => this.session()?.scopes?.includes(scope) ?? false));
  readonly canManageBlog = computed(
    () => this.isAdmin() || (this.session()?.scopes?.includes('blog:manage') ?? false) || (this.session()?.scopes?.includes('cms:admin') ?? false),
  );
  readonly canManageAdoptions = computed(
    () => this.isAdmin() || (this.session()?.scopes?.includes('adoptions:manage') ?? false) || (this.session()?.scopes?.includes('cms:admin') ?? false),
  );
  readonly canManageCms = computed(
    () => this.isAdmin() || (this.session()?.scopes?.includes('cms:admin') ?? false),
  );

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

  refreshProfile() {
    return this.http.get<SessionUser>('/api/auth/me', {
      headers: this.authHeaders(),
    }).pipe(tap((user) => this.setSession({ ...user, token: user.token ?? this.session()?.token })));
  }

  updateProfile(profile: {
    username?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    city?: string;
  }) {
    return this.http.put<SessionUser>('/api/auth/me', profile, {
      headers: this.authHeaders(),
    }).pipe(tap((user) => this.setSession({ ...user, token: user.token ?? this.session()?.token })));
  }

  logout(): void {
    this.session.set(null);
    this.storage?.removeItem(AUTH_STORAGE_KEY);
    void this.router.navigate(['/konto']);
  }

  private authHeaders(): Record<string, string> {
    const token = this.session()?.token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private readSession(): SessionUser | null {
    try {
      const rawSession = this.storage?.getItem(AUTH_STORAGE_KEY);
      if (!rawSession) return null;

      const session = JSON.parse(rawSession) as SessionUser;
      if (!this.hasValidToken(session.token)) {
        this.storage?.removeItem(AUTH_STORAGE_KEY);
        return null;
      }
      return session;
    } catch {
      this.storage?.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
  }

  private hasValidToken(token?: string): boolean {
    if (!token) return false;
    try {
      const [payload] = token.split('.');
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
      const claims = JSON.parse(atob(normalized)) as { exp?: number };
      return typeof claims.exp === 'number' && claims.exp > Date.now();
    } catch {
      return false;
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
