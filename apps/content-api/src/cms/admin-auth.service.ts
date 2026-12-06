import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';

export type SessionTokenPayload = {
  sub?: string;
  username?: string;
  email?: string;
  role?: string;
  scopes?: string[];
  exp?: number;
};

interface IdentitySessionResponse {
  id: string;
  username: string;
  email?: string;
  role: 'admin' | 'user';
  scopes?: string[];
}

@Injectable()
export class AdminAuthService {
  /** Synchronous token-only check kept for existing petitions callers/tests. */
  requireAdmin(authorization: string): SessionTokenPayload {
    const session = this.verifySessionToken(authorization);

    if (!session || session.role !== 'ADMIN') {
      throw new UnauthorizedException('Wymagane są uprawnienia administratora.');
    }

    return session;
  }

  /**
   * Verifies the bearer token live against identity-api (/api/auth/session) so
   * role/scope revocations and account deactivations take effect immediately.
   */
  async requireLiveAdmin(authorization: string): Promise<SessionTokenPayload> {
    const session = await this.verifyLiveSession(authorization);
    if (session.role !== 'ADMIN') {
      throw new ForbiddenException('Wymagane są uprawnienia administratora.');
    }
    return session;
  }

  async requireLiveAnyScope(authorization: string, allowedScopes: string[]): Promise<SessionTokenPayload> {
    const session = await this.verifyLiveSession(authorization);
    if (session.role === 'ADMIN') {
      return session;
    }

    const userScopes = new Set(Array.isArray(session.scopes) ? session.scopes : []);
    if (!allowedScopes.some((scope) => userScopes.has(scope))) {
      throw new ForbiddenException('Brak wymaganych uprawnień do tej operacji.');
    }

    return session;
  }

  async tryVerifyLiveSession(authorization: string): Promise<SessionTokenPayload | null> {
    if (!authorization.startsWith('Bearer ')) return null;
    try {
      return await this.verifyLiveSession(authorization);
    } catch {
      return null;
    }
  }

  tryGetSession(authorization: string): SessionTokenPayload | null {
    return this.verifySessionToken(authorization);
  }

  verifyInternalAuditSignature(signature: string, timestamp: string, payloadJson: string): boolean {
    if (!signature || !timestamp) return false;
    const ts = Number(timestamp);
    if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 60_000) {
      return false;
    }
    try {
      const expected = createHmac('sha256', this.sessionSecret())
        .update(`audit:${timestamp}:${payloadJson}`)
        .digest('base64url');
      const expectedBuf = Buffer.from(expected);
      const sigBuf = Buffer.from(signature);
      return expectedBuf.length === sigBuf.length && timingSafeEqual(expectedBuf, sigBuf);
    } catch {
      return false;
    }
  }

  private async verifyLiveSession(authorization: string): Promise<SessionTokenPayload> {
    // Fast local signature pre-check before hitting identity-api
    const localSession = this.verifySessionToken(authorization);
    if (!localSession?.sub) {
      throw new UnauthorizedException('Sesja użytkownika jest nieprawidłowa lub wygasła.');
    }

    const baseUrl = (process.env.IDENTITY_API_URL ?? 'http://localhost:3002').replace(/\/+$/, '');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await globalThis.fetch(`${baseUrl}/api/auth/session`, {
        headers: { authorization },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new UnauthorizedException('Sesja użytkownika jest nieprawidłowa, wygasła lub konto zostało zablokowane.');
      }

      const live = (await response.json()) as IdentitySessionResponse;
      return {
        sub: live.id,
        username: live.username,
        email: live.email,
        role: live.role === 'admin' ? 'ADMIN' : 'USER',
        scopes: Array.isArray(live.scopes) ? live.scopes : [],
        exp: localSession.exp,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ForbiddenException) {
        throw error;
      }
      throw new UnauthorizedException('Nie udało się zweryfikować sesji użytkownika.');
    } finally {
      clearTimeout(timer);
    }
  }

  private verifySessionToken(authorization: string): SessionTokenPayload | null {
    const token = authorization.startsWith('Bearer ') ? authorization.slice('Bearer '.length).trim() : '';
    const [payload, signature] = token.split('.');

    if (!payload || !signature) {
      return null;
    }

    const expected = createHmac('sha256', this.sessionSecret()).update(payload).digest('base64url');
    const expectedBuffer = Buffer.from(expected);
    const signatureBuffer = Buffer.from(signature);

    if (expectedBuffer.length !== signatureBuffer.length || !timingSafeEqual(expectedBuffer, signatureBuffer)) {
      return null;
    }

    try {
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as SessionTokenPayload;
      return decoded.exp && decoded.exp > Date.now() ? decoded : null;
    } catch {
      return null;
    }
  }

  private sessionSecret(): string {
    const secret = process.env.IDENTITY_SESSION_SECRET ?? process.env.AUTH_SESSION_SECRET;
    if (!secret) {
      throw new Error('IDENTITY_SESSION_SECRET or AUTH_SESSION_SECRET is required');
    }

    return secret;
  }
}
