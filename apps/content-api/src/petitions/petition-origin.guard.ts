import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

// Local dev servers (kn-frontend runs on 4300; same list as CORS in main.ts).
const DEV_ORIGINS = [
  'http://localhost:4200',
  'http://127.0.0.1:4200',
  'http://localhost:4300',
  'http://127.0.0.1:4300',
];

/**
 * Browser POSTs to the petitions API must come from the foundation's site
 * (APP_PUBLIC_URL), never from the shop domain or a third-party page.
 * Requests without an Origin header (non-browser clients) are let through;
 * rate limits and tokens still apply to them.
 */
@Injectable()
export class PetitionOriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const origin = context.switchToHttp().getRequest<Request>().headers.origin;
    if (!origin) return true;

    if (!allowedOrigins().includes(origin.replace(/\/+$/, ''))) {
      throw new ForbiddenException();
    }

    return true;
  }
}

function allowedOrigins(): string[] {
  const origins = [...DEV_ORIGINS];
  const publicUrl = process.env.APP_PUBLIC_URL;
  if (publicUrl) {
    try {
      const url = new URL(publicUrl);
      origins.push(url.origin);
      if (url.hostname.startsWith('www.'))
        origins.push(`${url.protocol}//${url.host.slice(4)}`);
      else origins.push(`${url.protocol}//www.${url.host}`);
    } catch {
      // Invalid APP_PUBLIC_URL: only development origins are allowed.
    }
  }

  return origins;
}
