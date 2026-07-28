import { BadRequestException, Injectable } from '@nestjs/common';
import { createSign } from 'node:crypto';

type SearchConsoleDimension = 'date' | 'query' | 'page' | 'country' | 'device';

type SearchConsoleApiRow = {
  keys?: string[];
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
};

type SearchConsoleApiResponse = {
  rows?: SearchConsoleApiRow[];
};

type SearchConsoleSitesResponse = {
  siteEntry?: Array<{ siteUrl?: string; permissionLevel?: string }>;
};

export type SearchConsoleStatsQuery = {
  startDate?: string;
  endDate?: string;
  dimensions?: string[];
  rowLimit?: number;
};

@Injectable()
export class SearchConsoleService {
  private cachedToken?: { accessToken: string; expiresAt: number };

  async getStats(query: SearchConsoleStatsQuery) {
    const configuredSiteUrl = this.normalizeSiteUrl(this.requiredEnv('GOOGLE_SEARCH_CONSOLE_SITE_URL'));
    const dimensions = this.normalizeDimensions(query.dimensions);
    const { startDate, endDate } = this.normalizeDates(query.startDate, query.endDate);
    const rowLimit = this.normalizeRowLimit(query.rowLimit);
    const accessToken = await this.accessToken();
    const siteUrl = await this.resolveAccessibleSiteUrl(configuredSiteUrl, accessToken);
    const [details, summary] = await Promise.all([
      this.querySearchAnalytics(siteUrl, accessToken, { startDate, endDate, dimensions, rowLimit, searchType: 'web' }),
      this.querySearchAnalytics(siteUrl, accessToken, { startDate, endDate, rowLimit: 1, searchType: 'web' }),
    ]);
    const rows = (details.rows ?? []).map((row) => ({
      keys: row.keys ?? [],
      clicks: row.clicks ?? 0,
      impressions: row.impressions ?? 0,
      ctr: row.ctr ?? 0,
      position: row.position ?? 0,
    }));
    const totalRow = summary.rows?.[0];

    return {
      siteUrl,
      startDate,
      endDate,
      dimensions,
      rows,
      totals: {
        clicks: totalRow?.clicks ?? 0,
        impressions: totalRow?.impressions ?? 0,
        ctr: totalRow?.ctr ?? 0,
      },
    };
  }

  private async resolveAccessibleSiteUrl(configuredSiteUrl: string, accessToken: string): Promise<string> {
    const response = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) {
      const details = await response.text().catch(() => '');
      throw new BadRequestException(`Nie udało się pobrać listy właściwości Search Console.${details ? ` Google: ${this.googleErrorMessage(details)}` : ''}`);
    }

    const payload = (await response.json()) as SearchConsoleSitesResponse;
    const accessible = (payload.siteEntry ?? [])
      .filter((entry) => entry.siteUrl && entry.permissionLevel !== 'siteUnverifiedUser')
      .map((entry) => entry.siteUrl as string);
    if (accessible.includes(configuredSiteUrl)) return configuredSiteUrl;

    const configuredHost = this.siteHostname(configuredSiteUrl);
    const matching = accessible.filter((siteUrl) => this.siteHostname(siteUrl) === configuredHost);
    if (matching.length === 1) return matching[0];

    const available = accessible.length ? accessible.join(', ') : 'brak';
    throw new BadRequestException(
      `Konto usługi nie ma dostępu do ${configuredSiteUrl}. Właściwości widoczne dla tego konta: ${available}. `
      + 'Nadaj dostęp do właściwej pozycji albo ustaw GOOGLE_SEARCH_CONSOLE_SITE_URL dokładnie na jedną z nich.',
    );
  }

  private siteHostname(siteUrl: string): string {
    if (siteUrl.startsWith('sc-domain:')) return siteUrl.slice('sc-domain:'.length).replace(/^www\./, '').toLowerCase();
    try {
      return new URL(siteUrl).hostname.replace(/^www\./, '').toLowerCase();
    } catch {
      return '';
    }
  }

  private async querySearchAnalytics(siteUrl: string, accessToken: string, body: object): Promise<SearchConsoleApiResponse> {
    const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${accessToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      throw new BadRequestException(this.searchConsoleError(response.status, details, siteUrl));
    }

    return (await response.json()) as SearchConsoleApiResponse;
  }

  private searchConsoleError(status: number, details: string, siteUrl: string): string {
    const reason = this.googleErrorMessage(details);
    if (status === 403) {
      return `Google Search Console odmówił dostępu do ${siteUrl}. Dodaj konto usługi z GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL jako użytkownika tej właściwości oraz upewnij się, że Search Console API jest włączone.${reason ? ` Google: ${reason}` : ''}`;
    }
    if (status === 404) {
      return `Google Search Console nie znalazł właściwości ${siteUrl}. Sprawdź GOOGLE_SEARCH_CONSOLE_SITE_URL i zgodność z właściwością dodaną w Search Console.${reason ? ` Google: ${reason}` : ''}`;
    }
    return `Google Search Console zwrócił błąd ${status}.${reason ? ` Google: ${reason}` : ''}`;
  }

  private googleErrorMessage(details: string): string {
    try {
      const parsed = JSON.parse(details) as { error?: { message?: string } };
      return parsed.error?.message?.trim() ?? '';
    } catch {
      return details.trim().slice(0, 500);
    }
  }

  private async accessToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expiresAt > Date.now() + 60_000) {
      return this.cachedToken.accessToken;
    }

    const clientEmail = this.requiredEnv('GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL');
    const privateKey = this.requiredEnv('GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY').replace(/\\n/g, '\n');
    const now = Math.floor(Date.now() / 1000);
    const assertion = this.jwt(
      { alg: 'RS256', typ: 'JWT' },
      {
        iss: clientEmail,
        scope: 'https://www.googleapis.com/auth/webmasters.readonly',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600,
      },
      privateKey,
    );
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      throw new BadRequestException(`Nie uda\u0142o si\u0119 pobra\u0107 tokenu Google${details ? `: ${details}` : ''}`);
    }

    const token = (await response.json()) as { access_token?: string; expires_in?: number };
    if (!token.access_token) {
      throw new BadRequestException('Google nie zwr\u00f3ci\u0142 access_token.');
    }

    this.cachedToken = {
      accessToken: token.access_token,
      expiresAt: Date.now() + (token.expires_in ?? 3600) * 1000,
    };

    return this.cachedToken.accessToken;
  }

  private jwt(header: object, payload: object, privateKey: string): string {
    const encodedHeader = this.base64Url(JSON.stringify(header));
    const encodedPayload = this.base64Url(JSON.stringify(payload));
    const content = `${encodedHeader}.${encodedPayload}`;
    const signature = createSign('RSA-SHA256').update(content).sign(privateKey, 'base64url');

    return `${content}.${signature}`;
  }

  private base64Url(value: string): string {
    return Buffer.from(value).toString('base64url');
  }

  private normalizeDates(startDate?: string, endDate?: string): { startDate: string; endDate: string } {
    const today = new Date();
    const defaultEnd = new Date(today);
    defaultEnd.setDate(today.getDate() - 2);
    const defaultStart = new Date(defaultEnd);
    defaultStart.setDate(defaultEnd.getDate() - 27);
    const normalizedEnd = endDate || this.formatDate(defaultEnd);
    const normalizedStart = startDate || this.formatDate(defaultStart);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedStart) || !/^\d{4}-\d{2}-\d{2}$/.test(normalizedEnd)) {
      throw new BadRequestException('Daty musz\u0105 mie\u0107 format YYYY-MM-DD.');
    }

    return { startDate: normalizedStart, endDate: normalizedEnd };
  }

  private normalizeDimensions(dimensions?: string[]): SearchConsoleDimension[] {
    const allowed = new Set<SearchConsoleDimension>(['date', 'query', 'page', 'country', 'device']);
    const selected = dimensions?.length ? dimensions : ['query'];
    const normalized = selected.filter((dimension): dimension is SearchConsoleDimension => allowed.has(dimension as SearchConsoleDimension));

    return normalized.length ? normalized : ['query'];
  }

  private normalizeRowLimit(rowLimit?: number): number {
    const limit = Number(rowLimit ?? 25);
    return Number.isFinite(limit) ? Math.min(Math.max(Math.floor(limit), 1), 250) : 25;
  }

  private normalizeSiteUrl(configuredSiteUrl: string): string {
    if (configuredSiteUrl.startsWith('sc-domain:')) return configuredSiteUrl;

    try {
      const url = new URL(configuredSiteUrl);
      if (url.pathname === '/' && !url.search && !url.hash) {
        return `sc-domain:${url.hostname.replace(/^www\./, '')}`;
      }
    } catch {
      return configuredSiteUrl;
    }

    return configuredSiteUrl;
  }

  private formatDate(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  private requiredEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
      throw new BadRequestException(`Brakuje zmiennej \u015brodowiskowej ${name}.`);
    }

    return value;
  }
}
