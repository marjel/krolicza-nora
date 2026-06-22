import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';

import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { ContentApiService } from '../../../core/content-api.service';
import {
  ContentActionBarComponent,
  ContentAsideComponent,
  ContentMediaComponent,
  ContentTagsComponent,
  SurfaceCardComponent,
} from '@krolicza-nora/ui';

@Component({
  selector: 'app-blog-page',
  imports: [
    RouterLink,
    SurfaceCardComponent,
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
  protected readonly selectedTags = signal<string[]>([]);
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
  protected readonly visibleSelectedTags = computed(() => this.selectedTags().length ? this.selectedTags() : this.allTagSlugs());
  protected readonly filteredArticles = computed(() => {
    const selected = this.visibleSelectedTags();
    const allTagsSelected = selected.length === this.allTagSlugs().length;

    return selected.length && !allTagsSelected
      ? this.content().articles.filter((article) => selected.some((slug) => article.tags?.some((tag) => tag.slug === slug)))
      : this.content().articles;
  });

  protected toggleTag(slug: string): void {
    this.selectedTags.update((selected) => {
      const activeSelection = selected.length ? selected : this.allTagSlugs();

      return activeSelection.includes(slug)
        ? activeSelection.filter((selectedSlug) => selectedSlug !== slug)
        : [...activeSelection, slug];
    });
  }

  protected selectAllTags(): void {
    this.selectedTags.set(this.allTagSlugs());
  }

  protected isTagSelected(slug: string): boolean {
    return this.visibleSelectedTags().includes(slug);
  }

  protected normalizedImageAlign(): string {
    const alignment = this.content().main?.imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }
}
