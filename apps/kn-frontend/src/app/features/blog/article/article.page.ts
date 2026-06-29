import { Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { combineLatest, switchMap } from 'rxjs';

import { AuthStore } from '../../../core/auth.store';
import { BlogArticleComment } from '../../../core/cms-content';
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
  private readonly route = inject(ActivatedRoute);
  private readonly contentApi = inject(ContentApiService);
  private readonly auth = inject(AuthStore);
  private readonly notifications = inject(NotificationService);
  private readonly cmsRefresh = inject(CmsRefreshService);

  protected readonly commentBody = signal('');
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

  protected articleMeta(): string {
    const parts = [
      'Autor: ' + (this.article().author || 'Kr\u00f3licza Nora'),
      this.article().updatedAt ? 'Aktualizacja: ' + this.formatDate(this.article().updatedAt) : '',
    ].filter(Boolean);
    return parts.join(' \u00b7 ');
  }

  protected formatDate(value: string | null | undefined): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium' }).format(date);
  }

  protected normalizedImageAlign(): string {
    const alignment = this.article().main?.imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }

  protected trackComment(_index: number, comment: BlogArticleComment): number {
    return comment.id;
  }
}
