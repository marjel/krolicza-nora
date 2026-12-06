import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserScope } from '@krolicza-nora/auth';

import { AuthStore } from './auth.store';

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  const router = inject(Router);

  return auth.isAdmin() ? true : router.createUrlTree(['/konto'], { queryParams: { redirect: '/admin' } });
};

export function scopeGuard(allowedScopes: UserScope[]): CanActivateFn {
  return () => {
    const auth = inject(AuthStore);
    const router = inject(Router);

    return auth.hasAnyScope(allowedScopes)()
      ? true
      : router.createUrlTree(['/konto'], { queryParams: { redirect: '/admin' } });
  };
}
