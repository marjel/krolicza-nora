import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { PrismaService } from '../prisma/prisma.service';
import { uploadsPath } from '../uploads-path';

export interface FacebookAttachmentMedia {
  image?: { src?: string };
}

export interface FacebookAttachment {
  type?: string;
  media?: FacebookAttachmentMedia;
  subattachments?: {
    data?: Array<{ media?: FacebookAttachmentMedia }>;
  };
}

export interface FacebookPost {
  id: string;
  message?: string;
  created_time?: string;
  permalink_url?: string;
  attachments?: {
    data?: FacebookAttachment[];
  };
}

export interface FacebookSyncResult {
  configured: boolean;
  imported: number;
  skipped: number;
  totalFetched: number;
  importedSlugs: string[];
  error?: string;
}

export interface FacebookSyncStatus {
  configured: boolean;
  running: boolean;
  intervalMinutes: number;
  hashtagFilter: string | null;
  lastSyncAt: string | null;
  lastImportedCount: number;
  lastSkippedCount: number;
  lastError: string | null;
}

const POLISH_CHAR_MAP: Record<string, string> = {
  ą: 'a',
  ć: 'c',
  ę: 'e',
  ł: 'l',
  ń: 'n',
  ó: 'o',
  ś: 's',
  ź: 'z',
  ż: 'z',
  Ą: 'a',
  Ć: 'c',
  Ę: 'e',
  Ł: 'l',
  Ń: 'n',
  Ó: 'o',
  Ś: 's',
  Ź: 'z',
  Ż: 'z',
};

const MAX_IMAGES_PER_POST = 6;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function slugifyPolish(input: string): string {
  const transliterated = input.replace(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, (ch) => POLISH_CHAR_MAP[ch] ?? ch);
  return transliterated
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export function deriveTitleFromMessage(message: string, createdTime?: string): string {
  const firstLine = message
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0);

  if (firstLine) {
    const cleaned = firstLine.replace(/\s+/g, ' ').trim();
    if (cleaned.length <= 84) return cleaned;
    const cut = cleaned.slice(0, 81);
    const lastSpace = cut.lastIndexOf(' ');
    return `${(lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim()}…`;
  }

  const date = createdTime ? new Date(createdTime) : new Date();
  const formatted = Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('pl-PL', { dateStyle: 'short' }).format(date);
  return formatted ? `Post z Facebooka (${formatted})` : 'Post z Facebooka';
}

export function buildExcerptFromMessage(message: string): string {
  const plain = message.replace(/\s+/g, ' ').trim();
  if (!plain) return '';
  if (plain.length <= 220) return plain;
  const cut = plain.slice(0, 217);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 120 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function linkifyLine(escapedLine: string): string {
  return escapedLine.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>',
  );
}

export function formatFacebookBodyHtml(
  message: string,
  extraImageSrcs: string[],
  permalinkUrl?: string | null,
): string {
  const blocks = message
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block
        .split(/\r?\n/)
        .map((line) => linkifyLine(escapeHtml(line.trim())))
        .join('<br />');
      return `<p>${lines}</p>`;
    });

  for (const src of extraImageSrcs) {
    blocks.push(`<figure><img src="${escapeHtml(src)}" alt="Zdjęcie z wpisu na Facebooku" /></figure>`);
  }

  if (permalinkUrl && /^https?:\/\//i.test(permalinkUrl)) {
    blocks.push(
      `<p><a href="${escapeHtml(permalinkUrl)}" target="_blank" rel="noopener noreferrer">Zobacz oryginalny wpis na Facebooku</a></p>`,
    );
  }

  return blocks.join('\n');
}

export function extractFacebookImageUrls(post: FacebookPost): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  const pushUrl = (src?: string) => {
    if (!src || seen.has(src)) return;
    seen.add(src);
    urls.push(src);
  };

  for (const attachment of post.attachments?.data ?? []) {
    const subs = attachment.subattachments?.data ?? [];
    if (subs.length > 0) {
      for (const sub of subs) {
        pushUrl(sub.media?.image?.src);
      }
    } else {
      pushUrl(attachment.media?.image?.src);
    }
  }

  return urls.slice(0, MAX_IMAGES_PER_POST);
}

@Injectable()
export class FacebookSyncService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('FacebookSync');
  private timer?: NodeJS.Timeout;
  private running = false;
  private lastSyncAt: string | null = null;
  private lastImportedCount = 0;
  private lastSkippedCount = 0;
  private lastError: string | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    if (!process.env.DATABASE_URL || !this.isConfigured()) return;
    const intervalMinutes = this.intervalMinutes();
    if (intervalMinutes <= 0) return;

    this.logger.log(`Facebook sync enabled (every ${intervalMinutes} min)`);
    this.timer = setInterval(() => void this.syncNow(), intervalMinutes * 60_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  isConfigured(): boolean {
    const pageId = this.pageId();
    const token = this.accessToken();
    return Boolean(
      pageId &&
        token &&
        pageId !== 'change-me' &&
        token !== 'change-me',
    );
  }

  getStatus(): FacebookSyncStatus {
    return {
      configured: this.isConfigured(),
      running: this.running,
      intervalMinutes: this.intervalMinutes(),
      hashtagFilter: this.hashtagFilter() || null,
      lastSyncAt: this.lastSyncAt,
      lastImportedCount: this.lastImportedCount,
      lastSkippedCount: this.lastSkippedCount,
      lastError: this.lastError,
    };
  }

  async syncNow(): Promise<FacebookSyncResult> {
    if (!this.isConfigured()) {
      return {
        configured: false,
        imported: 0,
        skipped: 0,
        totalFetched: 0,
        importedSlugs: [],
        error: 'Integracja z Facebookiem nie jest skonfigurowana (brak FB_PAGE_ID lub FB_PAGE_ACCESS_TOKEN).',
      };
    }

    if (this.running) {
      return {
        configured: true,
        imported: 0,
        skipped: 0,
        totalFetched: 0,
        importedSlugs: [],
        error: 'Synchronizacja z Facebookiem jest już w toku.',
      };
    }

    this.running = true;
    this.lastError = null;

    try {
      const posts = await this.fetchPagePosts();
      const hashtag = this.hashtagFilter().toLowerCase();
      let imported = 0;
      let skipped = 0;
      const importedSlugs: string[] = [];

      // Process oldest first so newer posts get newer timestamps/IDs
      for (const post of [...posts].reverse()) {
        const message = (post.message ?? '').trim();
        const imageUrls = extractFacebookImageUrls(post);

        if (!message && imageUrls.length === 0) {
          skipped += 1;
          continue;
        }

        if (hashtag && !message.toLowerCase().includes(hashtag)) {
          skipped += 1;
          continue;
        }

        const existing = await this.prisma.cmsPage.findUnique({
          where: { facebookPostId: post.id },
          select: { id: true },
        });
        if (existing) {
          skipped += 1;
          continue;
        }

        const slug = await this.importPostAsDraft(post, message, imageUrls);
        imported += 1;
        importedSlugs.push(slug);
      }

      this.lastSyncAt = new Date().toISOString();
      this.lastImportedCount = imported;
      this.lastSkippedCount = skipped;

      if (imported > 0) {
        this.logger.log(`Imported ${imported} Facebook post(s) as blog drafts: ${importedSlugs.join(', ')}`);
      }

      return {
        configured: true,
        imported,
        skipped,
        totalFetched: posts.length,
        importedSlugs,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nieznany błąd synchronizacji z Facebookiem';
      this.lastError = message;
      this.logger.error(`Facebook sync failed: ${message}`);
      return {
        configured: true,
        imported: 0,
        skipped: 0,
        totalFetched: 0,
        importedSlugs: [],
        error: message,
      };
    } finally {
      this.running = false;
    }
  }

  private async fetchPagePosts(): Promise<FacebookPost[]> {
    const version = (process.env.FB_GRAPH_API_VERSION || 'v21.0').trim();
    const limit = Math.min(50, Math.max(1, Number(process.env.FB_SYNC_LIMIT || 15)));
    const fields = 'id,message,created_time,permalink_url,attachments{media,subattachments,type}';
    const url =
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(this.pageId())}/posts` +
      `?fields=${encodeURIComponent(fields)}&limit=${limit}&access_token=${encodeURIComponent(this.accessToken())}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await globalThis.fetch(url, { signal: controller.signal });
      const payload = (await response.json().catch(() => ({}))) as {
        data?: FacebookPost[];
        error?: { message?: string; code?: number };
      };

      if (!response.ok || payload.error) {
        const detail = payload.error?.message ?? `HTTP ${response.status}`;
        throw new Error(`Meta Graph API error: ${detail}`);
      }

      return Array.isArray(payload.data) ? payload.data : [];
    } finally {
      clearTimeout(timer);
    }
  }

  private async importPostAsDraft(
    post: FacebookPost,
    message: string,
    imageUrls: string[],
  ): Promise<string> {
    const title = deriveTitleFromMessage(message, post.created_time);
    const slug = await this.allocateUniqueSlug(title, post.id);
    const downloadedImages = await this.downloadImages(post.id, title, imageUrls);
    const [leadImage, ...extraImages] = downloadedImages;

    const excerpt = buildExcerptFromMessage(message);
    const htmlBody = formatFacebookBodyHtml(message, extraImages, post.permalink_url);
    const createdAt = post.created_time && !Number.isNaN(Date.parse(post.created_time))
      ? new Date(post.created_time)
      : new Date();

    await this.prisma.cmsPage.create({
      data: {
        slug,
        template: 'article',
        isPublished: false,
        facebookPostId: post.id,
        facebookPermalink: post.permalink_url ?? null,
        shortImageSrc: leadImage ?? null,
        shortImageAlt: leadImage ? title : null,
        mainImageSrc: leadImage ?? null,
        mainImageAlt: leadImage ? title : null,
        createdAt,
        translations: {
          create: {
            language: 'pl',
            eyebrow: 'Facebook',
            title,
            body: excerpt,
            shortBody: excerpt,
            longBody: htmlBody,
          },
        },
      },
    });

    return slug;
  }

  private async allocateUniqueSlug(title: string, postId: string): Promise<string> {
    const base = slugifyPolish(title) || `fb-${postId.replace(/[^a-z0-9]/gi, '').slice(-10).toLowerCase()}`;
    let candidate = base;
    let suffix = 2;

    while (await this.prisma.cmsPage.findUnique({ where: { slug: candidate }, select: { id: true } })) {
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }

    return candidate;
  }

  private async downloadImages(postId: string, title: string, urls: string[]): Promise<string[]> {
    if (urls.length === 0) return [];

    const fbDir = join(uploadsPath, 'facebook');
    await mkdir(fbDir, { recursive: true });

    const safePostId = postId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const savedSrcs: string[] = [];

    for (let index = 0; index < urls.length; index += 1) {
      const url = urls[index];
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15_000);
        const res = await globalThis.fetch(url, { signal: controller.signal });
        clearTimeout(timer);

        if (!res.ok) continue;
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (!contentType.startsWith('image/')) continue;

        const buffer = Buffer.from(await res.arrayBuffer());
        if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) continue;

        const ext = contentType.includes('png')
          ? '.png'
          : contentType.includes('webp')
            ? '.webp'
            : contentType.includes('gif')
              ? '.gif'
              : '.jpg';

        const filename = `fb-${safePostId}-${index + 1}${ext}`;
        await writeFile(join(fbDir, filename), buffer);
        const publicSrc = `/api/uploads/facebook/${filename}`;
        savedSrcs.push(publicSrc);

        await this.prisma.cmsAsset.upsert({
          where: { src: publicSrc },
          update: {},
          create: {
            name: `${title.slice(0, 60)} (${index + 1})`,
            src: publicSrc,
            alt: title,
            kind: 'IMAGE',
          },
        });
      } catch (err) {
        this.logger.warn(
          `Could not download Facebook image ${index + 1} for post ${postId}: ${err instanceof Error ? err.message : 'error'}`,
        );
      }
    }

    return savedSrcs;
  }

  private pageId(): string {
    return (process.env.FB_PAGE_ID || '').trim();
  }

  private accessToken(): string {
    return (process.env.FB_PAGE_ACCESS_TOKEN || '').trim();
  }

  private hashtagFilter(): string {
    return (process.env.FB_SYNC_HASHTAG_FILTER || '').trim();
  }

  private intervalMinutes(): number {
    const raw = Number(process.env.FB_SYNC_INTERVAL_MINUTES ?? 15);
    return Number.isFinite(raw) ? raw : 15;
  }
}
