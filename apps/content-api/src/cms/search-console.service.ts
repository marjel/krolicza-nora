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
    const siteUrl = this.requiredEnv('GOOGLE_SEARCH_CONSOLE_SITE_URL');
    const dimensions = this.normalizeDimensions(query.dimensions);
    const { startDate, endDate } = this.normalizeDates(query.startDate, query.endDate);
    const rowLimit = this.normalizeRowLimit(query.rowLimit);
    const accessToken = await this.accessToken();
    const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${accessToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        startDate,
        endDate,
        dimensions,
        rowLimit,
        searchType: 'web',
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      throw new BadRequestException(`Google Search Console zwrócił błąd ${response.status}${details ? `: ${details}` : ''}`);
    }

    const data = (await response.json()) as SearchConsoleApiResponse;
    const rows = (data.rows ?? []).map((row) => ({
      keys: row.keys ?? [],
      clicks: row.clicks ?? 0,
      impressions: row.impressions ?? 0,
      ctr: row.ctr ?? 0,
      position: row.position ?? 0,
    }));
    const totals = rows.reduce(
      (accumulator, row) => ({
        clicks: accumulator.clicks + row.clicks,
        impressions: accumulator.impressions + row.impressions,
      }),
      { clicks: 0, impressions: 0 },
    );

    return {
      siteUrl,
      startDate,
      endDate,
      dimensions,
      rows,
      totals: {
        ...totals,
        ctr: totals.impressions ? totals.clicks / totals.impressions : 0,
      },
    };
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
      throw new BadRequestException(`Nie udało się pobrać tokenu Google${details ? `: ${details}` : ''}`);
    }

    const token = (await response.json()) as { access_token?: string; expires_in?: number };
    if (!token.access_token) {
      throw new BadRequestException('Google nie zwrócił access_token.');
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
      throw new BadRequestException('Daty muszą mieć format YYYY-MM-DD.');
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

  private formatDate(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  private requiredEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
      throw new BadRequestException(`Brakuje zmiennej środowiskowej ${name}.`);
    }

    return value;
  }
}
