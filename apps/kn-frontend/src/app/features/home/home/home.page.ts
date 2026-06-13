import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { ContentApiService } from '../../../core/content-api.service';
import { SitePageTemplateComponent } from '../../content-page/templates/site-page-template.component';

@Component({
  selector: 'app-home-page',
  imports: [SitePageTemplateComponent],
  templateUrl: './home.page.html',
})
export class HomePage {
  private readonly contentApi = inject(ContentApiService);
  protected readonly content = toSignal(this.contentApi.getPage('home'), {
    initialValue: { slug: 'home', template: 'home', eyebrow: '', title: '', body: '', sections: [] },
  });
}
