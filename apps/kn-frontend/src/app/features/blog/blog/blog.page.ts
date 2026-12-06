import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, switchMap } from 'rxjs';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../../core/auth.store';
import { RowsOverflowDirective } from '../../../shared/rows-overflow/rows-overflow.directive';
import { BlogArticleSummary, imageFocus } from '../../../core/cms-content';
import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { ContentApiService } from '../../../core/content-api.service';
import { AdminApiService } from '../../admin/admin/admin-api.service';
import {
  ContentActionBarComponent,
  ContentAsideComponent,
  ContentMediaComponent,
  ContentTagsComponent,
} from '@krolicza-nora/ui';

const BLOG_SELECTED_TAGS_STORAGE_KEY = 'krolicza-nora-blog-selected-tags-v3';
type BlogSortMode = 'newest' | 'oldest';
type BlogStatusFilter = 'all' | 'published' | 'drafts';

interface StoredBlogTagSelection {
  selected: string[];
  known: string[];
}

@Component({
  selector: 'app-blog-page',
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatIconModule,
    RowsOverflowDirective,
    MatSelectModule,
    RouterLink,
    ContentActionBarComponent,
    ContentAsideComponent,
    ContentMediaComponent,
    ContentTagsComponent,
  ],
  templateUrl: './blog.page.html',
  styleUrl: './blog.page.css',
})
export class BlogPage {
  protected readonly imageFocus = imageFocus;
  private readonly contentApi = inject(ContentApiService);
  private readonly cmsRefresh = inject(CmsRefreshService);
  private readonly auth = inject(AuthStore);
  private readonly adminApi = inject(AdminApiService);
  private tagsInitialized = false;

  protected readonly isAdmin = this.auth.canManageBlog;
  protected readonly statusFilter = signal<BlogStatusFilter>('all');
  protected readonly fbSyncing = signal(false);
  protected readonly fbSyncMessage = signal<string | null>(null);
  protected readonly fbSyncError = signal(false);

  protected readonly content = toSignal(
    combineLatest([
      toObservable(this.cmsRefresh.revision),
      toObservable(this.auth.canManageBlog),
    ]).pipe(
      switchMap(([, canManageBlog]) => this.contentApi.getBlog(canManageBlog)),
    ), {
    initialValue: {
      eyebrow: 'Blog',
      title: 'Artykuły',
      body: '',
      tags: [],
      main: {
        body: '',
        buttons: [],
        image: null,
        imageDescription: null,
        imageAlign: 'left',
        imageSizeMode: 'width',
        imageMaxSize: null,
        buttonsAlign: 'left',
      },
      rightBlock: null,
      sections: [],
      articles: [],
    },
  });
  protected readonly selectedTags = signal<string[]>(this.readSelectedTags());
  protected readonly sortMode = signal<BlogSortMode>('newest');
  protected readonly pageSizeOptions = [6, 12, 20];
  protected readonly pageSize = signal(6);
  protected readonly pageIndex = signal(0);
  protected readonly availableTags = computed(() => {
    const tags = new Map<string, { slug: string; label: string; group?: string | null }>();
    for (const tag of this.content().tags ?? []) {
      tags.set(tag.slug, tag);
    }
    for (const article of this.content().articles) {
      for (const tag of article.tags ?? []) {
        tags.set(tag.slug, tag);
      }
    }
    return [...tags.values()].sort((first, second) => first.label.localeCompare(second.label));
  });
  protected readonly draftCount = computed(() =>
    this.content().articles.filter((article) => article.isPublished === false).length,
  );
  protected readonly allTagSlugs = computed(() => this.availableTags().map((tag) => tag.slug));
  protected readonly filteredArticles = computed(() => {
    const selected = this.selectedTags();
    const allSlugs = this.allTagSlugs();
    const allTagsSelected = allSlugs.length > 0 && allSlugs.every((slug) => selected.includes(slug));
    const status = this.isAdmin() ? this.statusFilter() : 'published';

    let articles = this.content().articles.filter((article) => {
      if (status === 'drafts') return article.isPublished === false;
      if (status === 'published') return article.isPublished !== false;
      return true;
    });

    if (selected.length && !allTagsSelected && status !== 'drafts') {
      articles = articles.filter((article) =>
        selected.some((slug) => article.tags?.some((tag) => tag.slug === slug)),
      );
    }

    return this.sortArticles(articles);
  });
  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredArticles().length / this.pageSize())));
  protected readonly hasMultiplePages = computed(() => this.totalPages() > 1);
  protected readonly pageSizeDisabled = computed(() => this.filteredArticles().length <= this.pageSizeOptions[0]);
  protected readonly pagedArticles = computed(() => {
    const page = Math.min(this.pageIndex(), this.totalPages() - 1);
    const start = page * this.pageSize();
    return this.filteredArticles().slice(start, start + this.pageSize());
  });

  constructor() {
    effect(() => {
      const allSlugs = this.allTagSlugs();
      if (this.tagsInitialized || !allSlugs.length) {
        return;
      }

      const storedTags = this.readStoredSelectedTags();
      const selected = storedTags === null ? allSlugs : this.mergeKnownTags(storedTags, allSlugs);

      this.tagsInitialized = true;
      this.setSelectedTags(selected);
    });
  }

  protected toggleTag(slug: string): void {
    const selected = this.selectedTags().includes(slug)
      ? this.selectedTags().filter((selectedSlug) => selectedSlug !== slug)
      : [...this.selectedTags(), slug];

    this.setSelectedTags(selected);
    this.pageIndex.set(0);
  }

  /** Phones: the tag filter shows two rows until expanded. */
  protected readonly tagsExpanded = signal(false);

  protected readonly allTagsSelected = computed(() => {
    const selected = this.selectedTags();
    const allSlugs = this.allTagSlugs();
    return allSlugs.length > 0 && allSlugs.every((slug) => selected.includes(slug));
  });

  /** Toggles all tags: with everything selected it clears the selection, so one tag can be picked. */
  protected selectAllTags(): void {
    this.setSelectedTags(this.allTagsSelected() ? [] : this.allTagSlugs());
    this.pageIndex.set(0);
  }

  protected setSortMode(value: BlogSortMode): void {
    this.sortMode.set(value);
    this.pageIndex.set(0);
  }

  protected setStatusFilter(value: BlogStatusFilter): void {
    this.statusFilter.set(value);
    this.pageIndex.set(0);
  }

  protected syncFromFacebook(): void {
    if (this.fbSyncing()) return;
    this.fbSyncing.set(true);
    this.fbSyncMessage.set(null);
    this.fbSyncError.set(false);

    this.adminApi.syncFacebookPosts().subscribe({
      next: (result) => {
        this.fbSyncing.set(false);
        if (result.error) {
          this.fbSyncError.set(true);
          this.fbSyncMessage.set(result.error);
          return;
        }
        if (result.imported > 0) {
          this.fbSyncMessage.set(`Zaimportowano ${result.imported} ${this.draftsLabel(result.imported)} z Facebooka.`);
          this.statusFilter.set('drafts');
          this.pageIndex.set(0);
          this.cmsRefresh.notifyContentChanged();
        } else {
          this.fbSyncMessage.set('Brak nowych postów do zaimportowania z Facebooka.');
        }
      },
      error: () => {
        this.fbSyncing.set(false);
        this.fbSyncError.set(true);
        this.fbSyncMessage.set('Nie udało się połączyć z synchronizacją Facebooka.');
      },
    });
  }

  private draftsLabel(count: number): string {
    if (count === 1) return 'nowy szkic';
    const lastDigit = count % 10;
    const lastTwo = count % 100;
    return lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14) ? 'nowe szkice' : 'nowych szkiców';
  }

  protected setPageSize(size: number): void {
    this.pageSize.set(Number(size));
    this.pageIndex.set(0);
  }

  protected nextPage(): void {
    this.pageIndex.update((page) => Math.min(this.totalPages() - 1, page + 1));
  }

  protected previousPage(): void {
    this.pageIndex.update((page) => Math.max(0, page - 1));
  }

  protected normalizedImageAlign(): string {
    const alignment = this.content().main?.imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }

  protected articleAside(article: BlogArticleSummary) {
    return {
      key: article.slug,
      title: article.title,
      titleUrl: `/blog/${article.slug}`,
      meta: this.articleSummaryMeta(article),
      body: this.articleSummaryBody(article),
      image: article.image,
      imageDescription: article.image?.description ?? null,
      imageAlign: 'left' as const,
      imageSizeMode: article.imageSizeMode ?? 'width',
      imageMaxSize: article.imageMaxSize ?? 200,
      linkLabel: 'Czytaj artykuł',
      linkUrl: `/blog/${article.slug}`,
      tags: article.tags ?? [],
      buttonsAlign: 'right' as const,
    };
  }

  protected plainText(value: string | null | undefined): string {
    return (value ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  }

  protected articlesLabel(count: number): string {
    if (count === 1) return 'artyku\u0142';
    const lastDigit = count % 10;
    const lastTwo = count % 100;
    return lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14) ? 'artyku\u0142y' : 'artyku\u0142\u00f3w';
  }

  protected articleSummaryBody(article: BlogArticleSummary): string {
    return article.excerpt || '';
  }

  protected articleSummaryMeta(article: BlogArticleSummary): string {
    const meta = [
      'Autor: ' + (article.author || 'Kr\u00f3licza Nora'),
      this.articleDate(article) ? this.formatDate(this.articleDate(article)) : '',
    ].filter(Boolean).join(' \u00b7 ');
    return meta;
  }

  protected formatDate(value: string | null | undefined): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium' }).format(date);
  }

  private setSelectedTags(tags: string[]): void {
    const allSlugs = this.allTagSlugs();

    this.selectedTags.set(tags);
    this.storage?.setItem(BLOG_SELECTED_TAGS_STORAGE_KEY, JSON.stringify({
      selected: tags,
      known: allSlugs,
    } satisfies StoredBlogTagSelection));
  }

  private readSelectedTags(): string[] {
    return [];
  }

  private readStoredSelectedTags(): StoredBlogTagSelection | null {
    const rawTags = this.storage?.getItem(BLOG_SELECTED_TAGS_STORAGE_KEY);
    if (rawTags === null || rawTags === undefined) {
      return null;
    }

    try {
      const tags = JSON.parse(rawTags);
      if (Array.isArray(tags)) {
        const selected = tags.filter((tag): tag is string => typeof tag === 'string');
        return { selected, known: selected };
      }

      if (tags && typeof tags === 'object') {
        const selected = Array.isArray(tags.selected)
          ? tags.selected.filter((tag: unknown): tag is string => typeof tag === 'string')
          : [];
        const known = Array.isArray(tags.known)
          ? tags.known.filter((tag: unknown): tag is string => typeof tag === 'string')
          : selected;
        return { selected, known };
      }

      return null;
    } catch {
      this.storage?.removeItem(BLOG_SELECTED_TAGS_STORAGE_KEY);
      return null;
    }
  }

  private mergeKnownTags(storedTags: StoredBlogTagSelection, allSlugs: string[]): string[] {
    const selected = storedTags.selected.filter((slug) => allSlugs.includes(slug));
    const known = storedTags.known.filter((slug) => allSlugs.includes(slug));
    const newSlugs = allSlugs.filter((slug) => !known.includes(slug));

    return [...new Set([...selected, ...newSlugs])];
  }

  protected articleDate(article: BlogArticleSummary): string {
    return article.publishedAt ?? article.updatedAt;
  }

  private sortArticles(articles: BlogArticleSummary[]): BlogArticleSummary[] {
    return [...articles].sort((first, second) => {
      const newestFirst = this.dateValue(this.articleDate(second)) - this.dateValue(this.articleDate(first));
      return this.sortMode() === 'oldest' ? -newestFirst : newestFirst;
    });
  }

  private dateValue(value: string | null | undefined): number {
    if (!value) return 0;
    const date = new Date(value).getTime();
    return Number.isNaN(date) ? 0 : date;
  }

  private get storage(): Storage | null {
    return typeof localStorage === 'undefined' ? null : localStorage;
  }
}
