import { Component, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';

import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { ContentApiService } from '../../../core/content-api.service';
import { HomePageTemplateComponent } from '../../content-page/templates/home-page-template.component';

@Component({
  selector: 'app-home-page',
  imports: [HomePageTemplateComponent],
  templateUrl: './home.page.html',
})
export class HomePage {
  private readonly contentApi = inject(ContentApiService);
  private readonly cmsRefresh = inject(CmsRefreshService);

  protected readonly content = toSignal(toObservable(this.cmsRefresh.revision).pipe(
    switchMap(() => this.contentApi.getPage('home')),
  ), {
    initialValue: { slug: 'home', template: 'home', eyebrow: '', title: '', body: '', sections: [] },
  });
}
