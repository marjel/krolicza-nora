import { ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'node:crypto';

import { AdminAuthService } from '../cms/admin-auth.service';
import { PetitionAdminAccessService } from './petition-admin-access.service';
import { PetitionsEnabledGuard } from './petitions-enabled.guard';

const SECRET = 'test-session-secret';

function bearer(payload: Record<string, unknown>): string {
  const encoded = Buffer.from(JSON.stringify({ exp: Date.now() + 60_000, ...payload })).toString('base64url');
  const signature = createHmac('sha256', SECRET).update(encoded).digest('base64url');
  return `Bearer ${encoded}.${signature}`;
}

describe('PetitionAdminAccessService', () => {
  const originalEnv = { ...process.env };
  const access = new PetitionAdminAccessService(new AdminAuthService());

  beforeEach(() => {
    process.env.IDENTITY_SESSION_SECRET = SECRET;
    delete process.env.PETITIONS_PERSONAL_DATA_ADMIN_IDS;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('rejects requests without an administrator session', () => {
    expect(() => access.requireAdmin('')).toThrow(UnauthorizedException);
    expect(() => access.requireAdmin(bearer({ sub: 'u1', role: 'CUSTOMER' }))).toThrow(UnauthorizedException);
  });

  it('allows administrators to manage petitions', () => {
    expect(access.requireAdmin(bearer({ sub: 'u1', role: 'ADMIN' })).sub).toBe('u1');
  });

  it('denies personal data to every administrator when the list is empty', () => {
    expect(() => access.requirePersonalDataAccess(bearer({ sub: 'u1', role: 'ADMIN' }))).toThrow(ForbiddenException);
  });

  it('allows personal data only to administrators on the closed list', () => {
    process.env.PETITIONS_PERSONAL_DATA_ADMIN_IDS = ' u2 , u3 ';
    expect(access.requirePersonalDataAccess(bearer({ sub: 'u3', role: 'ADMIN' })).sub).toBe('u3');
    expect(() => access.requirePersonalDataAccess(bearer({ sub: 'u1', role: 'ADMIN' }))).toThrow(ForbiddenException);
    expect(() => access.requirePersonalDataAccess(bearer({ sub: 'u2', role: 'CUSTOMER' }))).toThrow(UnauthorizedException);
  });
});

describe('PetitionsEnabledGuard', () => {
  const original = process.env.PETITIONS_ENABLED;

  afterEach(() => {
    process.env.PETITIONS_ENABLED = original;
  });

  it('hides the module unless explicitly enabled', () => {
    delete process.env.PETITIONS_ENABLED;
    expect(() => new PetitionsEnabledGuard().canActivate()).toThrow(NotFoundException);
    process.env.PETITIONS_ENABLED = '1';
    expect(() => new PetitionsEnabledGuard().canActivate()).toThrow(NotFoundException);
  });

  it('lets requests through when PETITIONS_ENABLED=true', () => {
    process.env.PETITIONS_ENABLED = 'true';
    expect(new PetitionsEnabledGuard().canActivate()).toBe(true);
  });
});
