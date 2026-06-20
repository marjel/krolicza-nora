import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ContentActionBarComponent, ContentAsideComponent, ContentMediaComponent, ContentTagsComponent } from '@krolicza-nora/ui';

import { CmsPageContent } from '../../../core/cms-content';

@Component({
  selector: 'app-site-page-template',
  imports: [MatIconModule, ContentActionBarComponent, ContentAsideComponent, ContentMediaComponent, ContentTagsComponent],
  templateUrl: './site-page-template.component.html',
  styleUrl: './site-page-template.component.css',
})
export class SitePageTemplateComponent {
  readonly content = input.required<CmsPageContent>();

  protected normalizedImageAlign(): string {
    const alignment = this.content().main?.imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }
}
