import { ForbiddenException, Injectable } from '@nestjs/common';

import { AdminAuthService } from '../cms/admin-auth.service';

export type PetitionAdminSession = ReturnType<AdminAuthService['requireAdmin']>;

/**
 * Server-side authorization for every administrative petition endpoint.
 *
 * Editing, publishing and aggregate reports require the ADMIN role. Personal
 * data of signatories additionally requires the session subject to be on the
 * closed list PETITIONS_PERSONAL_DATA_ADMIN_IDS (comma-separated identity-api
 * user ids). An empty or missing list denies access to everyone.
 */
@Injectable()
export class PetitionAdminAccessService {
  constructor(private readonly adminAuth: AdminAuthService) {}

  requireAdmin(authorization: string): PetitionAdminSession {
    return this.adminAuth.requireAdmin(authorization);
  }

  requirePersonalDataAccess(authorization: string): PetitionAdminSession {
    const session = this.requireAdmin(authorization);
    const subject = session.sub?.trim();

    if (!subject || !this.personalDataAdminIds().has(subject)) {
      throw new ForbiddenException(
        'Brak uprawnień do danych osób popierających petycje.',
      );
    }

    return session;
  }

  private personalDataAdminIds(): Set<string> {
    return new Set(
      (process.env.PETITIONS_PERSONAL_DATA_ADMIN_IDS ?? '')
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    );
  }
}
