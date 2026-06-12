import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ContentAsideComponent } from '@krolicza-nora/ui';

import { ContentApiService } from '../../core/content-api.service';

@Component({
  selector: 'app-contact-page',
  imports: [ContentAsideComponent],
  templateUrl: './contact.page.html',
})
export class ContactPage {
  private readonly contentApi = inject(ContentApiService);

  protected readonly content = toSignal(this.contentApi.getPage('kontakt'), {
    initialValue: { slug: 'kontakt', eyebrow: 'Kontakt', title: 'Kontakt', body: '', sections: [] },
  });
}
