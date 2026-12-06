import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

/** /dzialania/petycje/:slug/pdf — hands the download over to the API endpoint. */
@Component({
  selector: 'app-petition-pdf-redirect-page',
  template: '',
})
export class PetitionPdfRedirectPage {
  constructor() {
    const slug = inject(ActivatedRoute).snapshot.paramMap.get('slug') ?? '';
    window.location.replace(`/api/cms/petitions/${encodeURIComponent(slug)}/pdf`);
  }
}
