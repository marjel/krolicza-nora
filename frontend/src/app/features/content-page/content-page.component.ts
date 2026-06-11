import { Component, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';
import { combineLatest, switchMap } from 'rxjs';

import { CmsRefreshService } from '../../core/cms-refresh.service';
import { ContentApiService } from '../../core/content-api.service';
import { ContentAsideComponent } from '../../shared/content-aside/content-aside.component';

@Component({
  selector: 'app-content-page',
  imports: [MatIconModule, ContentAsideComponent],
  templateUrl: './content-page.component.html',
})
export class ContentPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly contentApi = inject(ContentApiService);
  private readonly cmsRefresh = inject(CmsRefreshService);

  protected readonly content = toSignal(
    combineLatest([this.route.data, toObservable(this.cmsRefresh.revision)]).pipe(
      switchMap(([data]) => this.contentApi.getPage(String(data['cmsSlug'] ?? ''))),
    ),
    { initialValue: { slug: '', eyebrow: '', title: '', body: '', sections: [] } },
  );
}
