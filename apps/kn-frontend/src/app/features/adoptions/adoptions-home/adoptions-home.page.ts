import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { ContentApiService } from '../../../core/content-api.service';
import { SitePageTemplateComponent } from '../../content-page/templates/site-page-template.component';

@Component({
  selector: 'app-adoptions-home-page',
  imports: [SitePageTemplateComponent],
  templateUrl: './adoptions-home.page.html',
})
export class AdoptionsHomePage {
  private readonly contentApi = inject(ContentApiService);

  protected readonly content = toSignal(this.contentApi.getPage('adopcje'), {
    initialValue: {
      slug: 'adopcje',
      template: 'site',
      eyebrow: 'Adopcje/Pomoc',
      title: 'Adopcje i pomoc',
      body: '',
      sections: [],
    },
  });
}
