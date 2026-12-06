import {
  buildExcerptFromMessage,
  deriveTitleFromMessage,
  extractFacebookImageUrls,
  FacebookSyncService,
  formatFacebookBodyHtml,
  slugifyPolish,
} from './facebook-sync.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('FacebookSyncService helpers', () => {
  it('transliterates Polish diacritics into clean slugs', () => {
    expect(slugifyPolish('Zażółć gęślą jaźń — nowy królik!')).toBe('zazolc-gesla-jazn-nowy-krolik');
  });

  it('derives a title from the first line and truncates long lines cleanly', () => {
    expect(deriveTitleFromMessage('Nowy podopieczny w fundacji\n\nWięcej szczegółów w opisie.')).toBe(
      'Nowy podopieczny w fundacji',
    );
    const longLine = 'Bardzo długi tytuł posta na Facebooku który zdecydowanie przekracza osiemdziesiąt cztery znaki i powinien zostać ucięty';
    const title = deriveTitleFromMessage(longLine);
    expect(title.length).toBeLessThanOrEqual(84);
    expect(title.endsWith('…')).toBe(true);
  });

  it('formats paragraphs, escapes HTML, and linkifies URLs', () => {
    const html = formatFacebookBodyHtml(
      'Pierwszy akapit <script>alert(1)</script>\n\nSprawdź https://krolicza-nora.com.pl',
      ['/api/uploads/facebook/fb-1-2.jpg'],
      'https://facebook.com/post/1',
    );
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('<a href="https://krolicza-nora.com.pl"');
    expect(html).toContain('<img src="/api/uploads/facebook/fb-1-2.jpg"');
    expect(html).toContain('Zobacz oryginalny wpis na Facebooku');
  });

  it('extracts unique image URLs from both single and album attachments', () => {
    const urls = extractFacebookImageUrls({
      id: '1_2',
      attachments: {
        data: [
          {
            subattachments: {
              data: [
                { media: { image: { src: 'https://img/a.jpg' } } },
                { media: { image: { src: 'https://img/b.jpg' } } },
                { media: { image: { src: 'https://img/a.jpg' } } },
              ],
            },
          },
        ],
      },
    });
    expect(urls).toEqual(['https://img/a.jpg', 'https://img/b.jpg']);
  });

  it('builds a clean excerpt', () => {
    expect(buildExcerptFromMessage('Krótki   tekst\nz nową linią')).toBe('Krótki tekst z nową linią');
  });
});

describe('FacebookSyncService', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    jest.restoreAllMocks();
  });

  it('reports unconfigured and skips sync when env vars are missing or placeholders', async () => {
    process.env.FB_PAGE_ID = 'change-me';
    process.env.FB_PAGE_ACCESS_TOKEN = 'change-me';
    const service = new FacebookSyncService({} as PrismaService);

    expect(service.isConfigured()).toBe(false);
    const result = await service.syncNow();
    expect(result.configured).toBe(false);
    expect(result.imported).toBe(0);
  });

  it('imports new posts as unpublished drafts and skips already-imported posts', async () => {
    process.env.FB_PAGE_ID = '12345';
    process.env.FB_PAGE_ACCESS_TOKEN = 'secret-token';
    process.env.FB_SYNC_HASHTAG_FILTER = '';

    const created: unknown[] = [];
    const prisma = {
      cmsPage: {
        findUnique: jest.fn(({ where }: { where: { facebookPostId?: string; slug?: string } }) => {
          if (where.facebookPostId === '12345_old') return Promise.resolve({ id: 1 });
          return Promise.resolve(null);
        }),
        create: jest.fn(({ data }: { data: unknown }) => {
          created.push(data);
          return Promise.resolve({ id: 2 });
        }),
      },
    } as unknown as PrismaService;

    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          {
            id: '12345_new',
            message: 'Nowy wpis z Facebooka\n\nTreść wpisu.',
            created_time: '2026-12-05T10:00:00+0000',
            permalink_url: 'https://facebook.com/12345_new',
          },
          {
            id: '12345_old',
            message: 'Już zaimportowany wpis',
          },
        ],
      }),
    } as Response);

    const service = new FacebookSyncService(prisma);
    const result = await service.syncNow();

    expect(result.configured).toBe(true);
    expect(result.imported).toBe(1);
    expect(result.skipped).toBe(1);
    expect(result.importedSlugs).toEqual(['nowy-wpis-z-facebooka']);
    expect(created).toHaveLength(1);
    expect((created[0] as { isPublished: boolean; facebookPostId: string }).isPublished).toBe(false);
    expect((created[0] as { facebookPostId: string }).facebookPostId).toBe('12345_new');
  });
});
