import { Component, DestroyRef, ElementRef, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { combineLatest, switchMap } from 'rxjs';

import { AuthStore } from '../../../core/auth.store';
import { BlogArticleComment, imageFocus } from '../../../core/cms-content';
import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { ContentApiService } from '../../../core/content-api.service';
import { NotificationService } from '../../../core/notification.service';
import { ArticleCommentTreeComponent } from './article-comment-tree.component';
import {
  ContentActionBarComponent,
  ContentAsideComponent,
  ContentMediaComponent,
  ContentTagsComponent,
} from '@krolicza-nora/ui';

@Component({
  selector: 'app-article-page',
  imports: [
    FormsModule,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    ContentActionBarComponent,
    ContentAsideComponent,
    ContentMediaComponent,
    ContentTagsComponent,
    ArticleCommentTreeComponent,
  ],
  templateUrl: './article.page.html',
  styleUrl: './article.page.css',
})
export class ArticlePage {
  protected readonly imageFocus = imageFocus;
  private readonly route = inject(ActivatedRoute);
  private readonly contentApi = inject(ContentApiService);
  private readonly auth = inject(AuthStore);
  private readonly notifications = inject(NotificationService);
  private readonly cmsRefresh = inject(CmsRefreshService);

  private readonly destroyRef = inject(DestroyRef);
  private readonly bodyRef = viewChild<ElementRef<HTMLElement>>('body');
  private headingObserver?: IntersectionObserver;

  protected readonly commentBody = signal('');
  protected readonly activeHeading = signal<string | null>(null);
  protected readonly replyBodies = signal<Record<number, string>>({});
  protected readonly user = this.auth.user;
  protected readonly isAdmin = this.auth.isAdmin;
  protected readonly article = toSignal(
    combineLatest([this.route.paramMap, toObservable(this.cmsRefresh.revision)]).pipe(
      switchMap(([params]) => this.contentApi.getArticle(params.get('slug') ?? '')),
    ),
    {
      initialValue: {
        slug: '',
        eyebrow: 'Blog',
        title: '',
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
        updatedAt: null,
        sections: [],
        comments: [],
        rating: { average: 0, count: 0, userValue: null },
      },
    },
  );

  // The article detail has no teaser image; the blog list does, so it serves as the cover.
  private readonly blog = toSignal(this.contentApi.getBlog(), { initialValue: null });
  protected readonly coverImage = computed(
    () => this.blog()?.articles.find((entry) => entry.slug === this.article().slug)?.image ?? null,
  );
  protected readonly bodyHtml = computed(() => this.article().main?.body || this.article().body || '');
  protected readonly toc = computed(() =>
    [...this.bodyHtml().matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)]
      .map((match, index) => ({ id: 'sekcja-' + (index + 1), label: this.stripHtml(match[1]) }))
      .filter((entry) => entry.label),
  );
  protected readonly readingMinutes = computed(() => {
    const words = this.stripHtml(this.bodyHtml()).split(' ').filter(Boolean).length;
    return words ? Math.max(1, Math.round(words / 200)) : 0;
  });
  protected readonly articleDate = computed(() => this.formatDate(this.article().publishedAt ?? this.article().updatedAt));
  protected readonly authorInitial = computed(() => (this.article().author || 'Królicza Nora').trim().charAt(0).toUpperCase());

  constructor() {
    // Give the CMS headings stable ids so the table of contents can link and highlight them.
    afterRenderEffect(() => {
      const toc = this.toc();
      const body = this.bodyRef()?.nativeElement;
      if (!body) return;

      const headings = [...body.querySelectorAll('h2')].filter((heading) => heading.textContent?.trim());
      headings.forEach((heading, index) => (heading.id = toc[index]?.id ?? ''));
      this.observeHeadings(headings);
    });
    this.destroyRef.onDestroy(() => this.headingObserver?.disconnect());
  }

  protected scrollToHeading(id: string, event: Event): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', '#' + id);
    this.activeHeading.set(id);
  }

  private observeHeadings(headings: HTMLElement[]): void {
    this.headingObserver?.disconnect();
    if (typeof IntersectionObserver === 'undefined' || !headings.length) return;

    this.headingObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) {
          this.activeHeading.set((visible[0].target as HTMLElement).id);
        }
      },
      { rootMargin: '-15% 0px -70% 0px' },
    );
    headings.forEach((heading) => this.headingObserver?.observe(heading));
  }

  private stripHtml(value: string): string {
    return value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  }

  protected submitComment(parentId: number | null = null): void {
    const body = parentId ? (this.replyBodies()[parentId] ?? '').trim() : this.commentBody().trim();
    if (!body) return;

    this.contentApi.addArticleComment(this.article().slug, body, parentId).subscribe({
      next: () => {
        if (parentId) {
          this.replyBodies.update((bodies) => ({ ...bodies, [parentId]: '' }));
        } else {
          this.commentBody.set('');
        }
        this.cmsRefresh.notifyContentChanged();
        this.notifications.success('Komentarz został dodany.');
      },
      error: () => this.notifications.error('Nie udało się wysłać komentarza.'),
    });
  }

  protected updateReplyBody(commentId: number, body: string): void {
    this.replyBodies.update((bodies) => ({ ...bodies, [commentId]: body }));
  }

  protected rate(value: number): void {
    this.contentApi.rateArticle(this.article().slug, value).subscribe({
      next: () => {
        this.cmsRefresh.notifyContentChanged();
        this.notifications.success('Ocena została zapisana.');
      },
      error: () => this.notifications.error('Nie udało się zapisać oceny.'),
    });
  }

  protected voteComment(event: { commentId: number; value: 1 | -1 }): void {
    this.contentApi.voteArticleComment(event.commentId, event.value).subscribe({
      next: () => {
        this.cmsRefresh.notifyContentChanged();
      },
      error: () => this.notifications.error('Nie udało się zapisać oceny komentarza.'),
    });
  }

  protected deleteComment(commentId: number): void {
    this.contentApi.deleteArticleComment(commentId).subscribe({
      next: () => {
        this.cmsRefresh.notifyContentChanged();
        this.notifications.success('Komentarz został usunięty.');
      },
      error: () => this.notifications.error('Nie udało się usunąć komentarza.'),
    });
  }

  protected formatDate(value: string | null | undefined): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long' }).format(date);
  }

  protected normalizedImageAlign(): string {
    const alignment = this.article().main?.imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }

  protected trackComment(_index: number, comment: BlogArticleComment): number {
    return comment.id;
  }
}
