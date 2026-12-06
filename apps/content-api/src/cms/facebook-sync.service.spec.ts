import {
  buildExcerptFromMessage,
  deriveTitleFromMessage,
  extractFacebookImageUrls,
  FacebookSyncService,
  formatFacebookBodyHtml,
  parseFacebookPostMeta,
  slugifyPolish,
} from './facebook-sync.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('FacebookSyncService helpers', () => {
  it('transliterates Polish diacritics into clean slugs', () => {
    expect(slugifyPolish('Zażółć gęślą jaźń — nowy królik!')).toBe('zazolc-gesla-jazn-nowy-krolik');
  });

  it('parses #blog and #news routing tags and #with_the_title hashtags with Polish letters', () => {
    const blog = parseFacebookPostMeta('#blog #Zażółć_gęślą_jaźń\n\nTreść wpisu na bloga.');
    expect(blog.kind).toBe('blog');
    expect(blog.explicitTitle).toBe('Zażółć gęślą jaźń');
    expect(blog.cleanedMessage).toBe('Treść wpisu na bloga.');

    const news = parseFacebookPostMeta('Ważna wiadomość dla wszystkich!\n\n#news #Pilna_zbiórka_na_siano');
    expect(news.kind).toBe('news');
    expect(news.explicitTitle).toBe('Pilna zbiórka na siano');
    expect(news.cleanedMessage).toBe('Ważna wiadomość dla wszystkich!');

    const untagged = parseFacebookPostMeta('Zwykły post bez znacznika.');
    expect(untagged.kind).toBeNull();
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

  it('imports #blog and #news posts as drafts, tags #news with Aktualności, and skips untagged/duplicate posts', async () => {
    process.env.FB_PAGE_ID = '12345';
    process.env.FB_PAGE_ACCESS_TOKEN = 'secret-token';
    process.env.FB_SYNC_HASHTAG_FILTER = '';

    const created: Array<Record<string, unknown>> = [];
    const prisma = {
      cmsTag: {
        upsert: jest.fn(() => Promise.resolve({ id: 99 })),
      },
      cmsPage: {
        findUnique: jest.fn(({ where }: { where: { facebookPostId?: string; slug?: string } }) => {
          if (where.facebookPostId === '12345_old') return Promise.resolve({ id: 1 });
          return Promise.resolve(null);
        }),
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          created.push(data);
          return Promise.resolve({ id: created.length + 1 });
        }),
      },
    } as unknown as PrismaService;

    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          {
            id: '12345_news',
            message: '#news #Pilna_zbiórka_na_siano\n\nPotrzebujemy wsparcia na zimę.',
            created_time: '2026-12-06T10:00:00+0000',
            permalink_url: 'https://facebook.com/12345_news',
          },
          {
            id: '12345_blog',
            message: '#blog #Nowy_wpis_z_Facebooka\n\nTreść wpisu.',
            created_time: '2026-12-05T10:00:00+0000',
            permalink_url: 'https://facebook.com/12345_blog',
          },
          {
            id: '12345_untagged',
            message: 'Post bez tagu nie powinien trafić na stronę.',
          },
          {
            id: '12345_old',
            message: '#blog Już zaimportowany wpis',
          },
        ],
      }),
    } as Response);

    const service = new FacebookSyncService(prisma);
    const result = await service.syncNow();

    expect(result.configured).toBe(true);
    expect(result.imported).toBe(2);
    expect(result.skipped).toBe(2);
    expect(result.importedSlugs).toEqual(['nowy-wpis-z-facebooka', 'pilna-zbiorka-na-siano']);
    expect(created).toHaveLength(2);

    const blogEntry = created[0] as { isPublished: boolean; translations: { create: { eyebrow: string; title: string } } };
    expect(blogEntry.isPublished).toBe(false);
    expect(blogEntry.translations.create.eyebrow).toBe('Blog');
    expect(blogEntry.translations.create.title).toBe('Nowy wpis z Facebooka');

    const newsEntry = created[1] as { isPublished: boolean; tags?: { create: { tagId: number } }; translations: { create: { eyebrow: string; title: string } } };
    expect(newsEntry.isPublished).toBe(false);
    expect(newsEntry.translations.create.eyebrow).toBe('Aktualności');
    expect(newsEntry.translations.create.title).toBe('Pilna zbiórka na siano');
    expect(newsEntry.tags).toEqual({ create: { tagId: 99 } });
  });

  it('respects cutoff date (FB_SYNC_SINCE) and auto-publish (FB_SYNC_AUTO_PUBLISH=true)', async () => {
    process.env.FB_PAGE_ID = '12345';
    process.env.FB_PAGE_ACCESS_TOKEN = 'secret-token';
    process.env.FB_SYNC_SINCE = '2026-12-01';
    process.env.FB_SYNC_AUTO_PUBLISH = 'true';

    const created: Array<Record<string, unknown>> = [];
    const prisma = {
      cmsTag: { upsert: jest.fn(() => Promise.resolve({ id: 99 })) },
      cmsPage: {
        findUnique: jest.fn(() => Promise.resolve(null)),
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          created.push(data);
          return Promise.resolve({ id: created.length });
        }),
      },
    } as unknown as PrismaService;

    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          {
            id: '12345_recent',
            message: '#news #Świeża_aktualność\n\nDzisiejszy wpis.',
            created_time: '2026-12-06T12:00:00+0000',
          },
          {
            id: '12345_ancient',
            message: '#blog #Stary_wpis_z_2023\n\nStary wpis sprzed lat.',
            created_time: '2023-05-01T12:00:00+0000',
          },
        ],
      }),
    } as Response);

    const service = new FacebookSyncService(prisma);
    const result = await service.syncNow();

    expect(result.imported).toBe(1);
    expect(result.skipped).toBe(1);
    expect(result.importedSlugs).toEqual(['swieza-aktualnosc']);
    expect((created[0] as { isPublished: boolean }).isPublished).toBe(true);
  });
});
