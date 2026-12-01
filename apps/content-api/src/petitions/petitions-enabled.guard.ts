import { CanActivate, Injectable, NotFoundException } from '@nestjs/common';

/**
 * The module stays invisible until PETITIONS_ENABLED=true. It is switched on
 * on staging for review and on production only after the board approves the
 * GDPR launch checklist (docs/petitions/ochrona-danych.md, section 6).
 */
export function petitionsEnabled(): boolean {
  return process.env.PETITIONS_ENABLED === 'true';
}

@Injectable()
export class PetitionsEnabledGuard implements CanActivate {
  canActivate(): boolean {
    if (!petitionsEnabled()) {
      throw new NotFoundException();
    }

    return true;
  }
}
