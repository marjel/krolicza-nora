import { Component, input } from '@angular/core';
import { CmsPageContent } from '../../../core/cms-content';
import { SitePageTemplateComponent } from './site-page-template.component';

@Component({
  selector: 'app-contact-page-template',
  imports: [SitePageTemplateComponent],
  template: '<app-site-page-template [content]="content()" />',
})
export class ContactPageTemplateComponent {
  readonly content = input.required<CmsPageContent>();
}
