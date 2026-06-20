import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';

import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { ContentApiService } from '../../../core/content-api.service';
import { ContentAsideComponent, ContentTagsComponent, SurfaceCardComponent } from '@krolicza-nora/ui';

@Component({
  selector: 'app-blog-page',
  imports: [RouterLink, SurfaceCardComponent, ContentAsideComponent, ContentTagsComponent],
  templateUrl: './blog.page.html',
})
export class BlogPage {
  private readonly contentApi = inject(ContentApiService);
  private readonly cmsRefresh = inject(CmsRefreshService);

  protected readonly content = toSignal(toObservable(this.cmsRefresh.revision).pipe(
    switchMap(() => this.contentApi.getBlog()),
  ), {
    initialValue: { eyebrow: 'Blog', title: 'Artykuły', body: '', sections: [], articles: [] },
  });
  protected readonly selectedTag = signal<string | null>(null);
  protected readonly availableTags = computed(() => {
    const tags = new Map<string, { slug: string; label: string; group?: string | null }>();
    for (const article of this.content().articles) {
      for (const tag of article.tags ?? []) {
        tags.set(tag.slug, tag);
      }
    }
    return [...tags.values()].sort((first, second) => first.label.localeCompare(second.label));
  });
  protected readonly filteredArticles = computed(() => {
    const selected = this.selectedTag();
    return selected
      ? this.content().articles.filter((article) => article.tags?.some((tag) => tag.slug === selected))
      : this.content().articles;
  });

  protected toggleTag(slug: string): void {
    this.selectedTag.set(this.selectedTag() === slug ? null : slug);
  }
}
