import { Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { combineLatest, switchMap } from 'rxjs';

import { AuthStore } from '../../../core/auth.store';
import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { ContentApiService } from '../../../core/content-api.service';
import { NotificationService } from '../../../core/notification.service';
import { ContentAsideComponent } from '@krolicza-nora/ui';

@Component({
  selector: 'app-article-page',
  imports: [FormsModule, MatButtonModule, MatIconModule, RouterLink, ContentAsideComponent],
  templateUrl: './article.page.html',
})
export class ArticlePage {
  private readonly route = inject(ActivatedRoute);
  private readonly contentApi = inject(ContentApiService);
  private readonly auth = inject(AuthStore);
  private readonly notifications = inject(NotificationService);
  private readonly cmsRefresh = inject(CmsRefreshService);

  protected readonly commentBody = signal('');
  protected readonly user = this.auth.user;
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
        updatedAt: null,
        sections: [],
        comments: [],
        rating: { average: 0, count: 0, userValue: null },
      },
    },
  );

  protected submitComment(): void {
    const body = this.commentBody().trim();
    if (!body) return;

    this.contentApi.addArticleComment(this.article().slug, body).subscribe({
      next: () => {
        this.commentBody.set('');
        this.notifications.success('Komentarz został wysłany do moderacji.');
      },
      error: () => this.notifications.error('Nie udało się wysłać komentarza.'),
    });
  }

  protected rate(value: number): void {
    this.contentApi.rateArticle(this.article().slug, value).subscribe({
      next: () => {
        const rating = this.article().rating;
        const totalBefore = rating.average * rating.count;

        if (rating.userValue) {
          rating.average = (totalBefore - rating.userValue + value) / rating.count;
        } else {
          rating.count += 1;
          rating.average = (totalBefore + value) / rating.count;
        }

        this.article().rating.userValue = value;
        this.notifications.success('Ocena została zapisana.');
      },
      error: () => this.notifications.error('Nie udało się zapisać oceny.'),
    });
  }
}
