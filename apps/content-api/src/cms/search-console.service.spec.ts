import { SearchConsoleService } from './search-console.service';

describe('SearchConsoleService', () => {
  const originalSiteUrl = process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL;

  afterEach(() => {
    process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL = originalSiteUrl;
    jest.restoreAllMocks();
  });

  it('uses the domain property and obtains totals without query dimensions', async () => {
    process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL = 'https://www.krolicza-nora.com.pl/';
    const service = new SearchConsoleService();
    (service as any).cachedToken = { accessToken: 'token', expiresAt: Date.now() + 120_000 };
    const fetchMock = jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({
        siteEntry: [{ siteUrl: 'sc-domain:krolicza-nora.com.pl', permissionLevel: 'siteFullUser' }],
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        rows: [{ keys: ['kr\u00f3liki'], clicks: 2, impressions: 20, ctr: 0.1, position: 3 }],
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        rows: [{ clicks: 7, impressions: 100, ctr: 0.07, position: 4 }],
      }), { status: 200 }));

    const result = await service.getStats({ startDate: '2026-06-01', endDate: '2026-06-30', dimensions: ['query'] });

    expect(result.siteUrl).toBe('sc-domain:krolicza-nora.com.pl');
    expect(result.totals).toEqual({ clicks: 7, impressions: 100, ctr: 0.07 });
    expect(fetchMock.mock.calls[1][0]).toContain('sc-domain%3Akrolicza-nora.com.pl');
    expect(JSON.parse(String(fetchMock.mock.calls[2][1]?.body))).not.toHaveProperty('dimensions');
  });

  it('uses the JWT bearer grant type required by Google OAuth', async () => {
    process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL = 'sc-domain:krolicza-nora.com.pl';
    process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL = 'service@example.test';
    process.env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY = 'private-key';
    const service = new SearchConsoleService();
    jest.spyOn(service as any, 'jwt').mockReturnValue('signed-assertion');
    const fetchMock = jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'token', expires_in: 3600 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        siteEntry: [{ siteUrl: 'sc-domain:krolicza-nora.com.pl', permissionLevel: 'siteFullUser' }],
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ rows: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ rows: [] }), { status: 200 }));

    await service.getStats({ dimensions: ['query'] });

    const tokenRequest = fetchMock.mock.calls[0][1];
    expect(String(tokenRequest?.body)).toContain('grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer');
  });

  it('uses an accessible URL-prefix property for the configured domain', async () => {
    process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL = 'sc-domain:krolicza-nora.com.pl';
    const service = new SearchConsoleService();
    (service as any).cachedToken = { accessToken: 'token', expiresAt: Date.now() + 120_000 };
    const fetchMock = jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({
        siteEntry: [{ siteUrl: 'https://krolicza-nora.com.pl/', permissionLevel: 'siteFullUser' }],
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ rows: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ rows: [] }), { status: 200 }));

    const result = await service.getStats({ dimensions: ['query'] });

    expect(result.siteUrl).toBe('https://krolicza-nora.com.pl/');
    expect(fetchMock.mock.calls[1][0]).toContain('https%3A%2F%2Fkrolicza-nora.com.pl%2F');
  });
});
