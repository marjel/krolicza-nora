import { Component, input } from '@angular/core';
import { CmsPageContent } from '../../../core/cms-content';
import { SitePageTemplateComponent } from './site-page-template.component';

@Component({
  selector: 'app-adoptions-page-template',
  imports: [SitePageTemplateComponent],
  template: '<app-site-page-template [content]="content()" />',
})
export class AdoptionsPageTemplateComponent {
  readonly content = input.required<CmsPageContent>();
}
