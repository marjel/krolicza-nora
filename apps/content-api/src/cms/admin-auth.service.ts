import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';

type SessionTokenPayload = {
  sub?: string;
  username?: string;
  email?: string;
  role?: string;
  exp?: number;
};

@Injectable()
export class AdminAuthService {
  requireAdmin(authorization: string): SessionTokenPayload {
    const session = this.verifySessionToken(authorization);

    if (!session || session.role !== 'ADMIN') {
      throw new UnauthorizedException('Wymagane są uprawnienia administratora.');
    }

    return session;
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
