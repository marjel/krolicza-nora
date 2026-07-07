import { Component, computed, effect, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';

import { BlogArticleSummary } from '../../../core/cms-content';
import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { ContentApiService } from '../../../core/content-api.service';
import {
  ContentActionBarComponent,
  ContentAsideComponent,
  ContentMediaComponent,
  ContentTagsComponent,
} from '@krolicza-nora/ui';

const BLOG_SELECTED_TAGS_STORAGE_KEY = 'krolicza-nora-blog-selected-tags-v3';

interface StoredBlogTagSelection {
  selected: string[];
  known: string[];
}

@Component({
  selector: 'app-blog-page',
  imports: [
    ContentActionBarComponent,
    ContentAsideComponent,
    ContentMediaComponent,
    ContentTagsComponent,
  ],
  templateUrl: './blog.page.html',
  styleUrl: './blog.page.css',
})
export class BlogPage {
  private readonly contentApi = inject(ContentApiService);
  private readonly cmsRefresh = inject(CmsRefreshService);
  private tagsInitialized = false;

  protected readonly content = toSignal(toObservable(this.cmsRefresh.revision).pipe(
    switchMap(() => this.contentApi.getBlog()),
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
  protected readonly allTagSlugs = computed(() => this.availableTags().map((tag) => tag.slug));
  protected readonly filteredArticles = computed(() => {
    const selected = this.selectedTags();
    const allSlugs = this.allTagSlugs();
    const allTagsSelected = allSlugs.length > 0 && allSlugs.every((slug) => selected.includes(slug));

    if (!selected.length || allTagsSelected) {
      return this.content().articles;
    }

    return selected.length
      ? this.content().articles.filter((article) => selected.some((slug) => article.tags?.some((tag) => tag.slug === slug)))
      : [];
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
  }

  protected selectAllTags(): void {
    this.setSelectedTags(this.allTagSlugs());
  }

  protected normalizedImageAlign(): string {
    const alignment = this.content().main?.imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }

  protected articleAside(article: BlogArticleSummary) {
    return {
      key: article.slug,
      title: article.title,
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

  protected articleSummaryBody(article: BlogArticleSummary): string {
    return article.excerpt || '';
  }

  protected articleSummaryMeta(article: BlogArticleSummary): string {
    const meta = [
      'Autor: ' + (article.author || 'Kr\u00f3licza Nora'),
      article.updatedAt ? 'Aktualizacja: ' + this.formatDate(article.updatedAt) : '',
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

  private get storage(): Storage | null {
    return typeof localStorage === 'undefined' ? null : localStorage;
  }
}
