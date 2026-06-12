import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { ContentApiService } from '../../../core/content-api.service';
import { SurfaceCardComponent } from '../../../shared/surface-card/surface-card.component';
import { ContentAsideComponent } from '../../../shared/content-aside/content-aside.component';

@Component({
  selector: 'app-blog-page',
  imports: [RouterLink, SurfaceCardComponent, ContentAsideComponent],
  templateUrl: './blog.page.html',
})
export class BlogPage {
  private readonly contentApi = inject(ContentApiService);
  protected readonly content = toSignal(this.contentApi.getBlog(), {
    initialValue: { eyebrow: 'Blog', title: 'Artykuły', body: '', sections: [], articles: [] },
  });
}
