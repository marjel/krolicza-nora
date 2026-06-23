import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { switchMap } from 'rxjs';

import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { ContentApiService } from '../../../core/content-api.service';
import {
  ContentActionBarComponent,
  ContentAsideComponent,
  ContentMediaComponent,
  ContentTagsComponent,
} from '@krolicza-nora/ui';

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
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly contentApi = inject(ContentApiService);
  private readonly cmsRefresh = inject(CmsRefreshService);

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
        imageAlign: 'top',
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
    const allTagsSelected = selected.length === this.allTagSlugs().length;

    return selected.length && !allTagsSelected
      ? this.content().articles.filter((article) => selected.some((slug) => article.tags?.some((tag) => tag.slug === slug)))
      : this.content().articles;
  });

  protected toggleTag(slug: string): void {
    const selected = this.selectedTags().includes(slug)
      ? this.selectedTags().filter((selectedSlug) => selectedSlug !== slug)
      : [...this.selectedTags(), slug];

    this.setSelectedTags(selected);
  }

  protected selectAllTags(): void {
    this.setSelectedTags(this.allTagSlugs());
  }

  protected isTagSelected(slug: string): boolean {
    return this.selectedTags().includes(slug);
  }

  protected normalizedImageAlign(): string {
    const alignment = this.content().main?.imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }

  protected articleAside(article: { slug: string; eyebrow: string; title: string; excerpt: string; image: any; imageSizeMode?: 'width' | 'height'; imageMaxSize?: number | null; tags?: any[] }) {
    return {
      key: article.slug,
      icon: 'article',
      title: article.title,
      body: article.excerpt,
      image: article.image,
      imageDescription: article.image?.description ?? null,
      imageAlign: 'top_left' as const,
      imageSizeMode: article.imageSizeMode ?? 'width',
      imageMaxSize: article.imageMaxSize ?? 400,
      linkLabel: 'Czytaj artykuł',
      linkUrl: `/blog/${article.slug}`,
      tags: article.tags ?? [],
      buttonsAlign: 'left' as const,
    };
  }

  private setSelectedTags(tags: string[]): void {
    this.selectedTags.set(tags);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tags: tags.length ? tags.join(',') : null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private readSelectedTags(): string[] {
    return (this.route.snapshot.queryParamMap.get('tags') ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
  }
}
