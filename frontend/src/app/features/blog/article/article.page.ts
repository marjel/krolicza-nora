import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';

import { ContentApiService } from '../../../core/content-api.service';

@Component({
  selector: 'app-article-page',
  imports: [RouterLink],
  templateUrl: './article.page.html',
})
export class ArticlePage {
  private readonly route = inject(ActivatedRoute);
  private readonly contentApi = inject(ContentApiService);

  protected readonly article = toSignal(
    this.route.paramMap.pipe(switchMap((params) => this.contentApi.getArticle(params.get('slug') ?? ''))),
    { initialValue: { slug: '', eyebrow: 'Blog', title: '', body: '', updatedAt: null, sections: [] } },
  );
}
