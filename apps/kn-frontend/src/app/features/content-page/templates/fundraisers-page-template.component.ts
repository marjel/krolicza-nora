import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ContentTagsComponent } from '@krolicza-nora/ui';

import { CmsAsideContent, CmsPageContent, imageFocus } from '../../../core/cms-content';

/**
 * Fundraisers page: the first section is the foundation's general fundraiser and is shown
 * as a wide, highlighted tile; the remaining sections are fundraisers for individual rabbits.
 * Each section's link points to the fundraiser (for example on pomagam.pl).
 */
@Component({
  selector: 'app-fundraisers-page-template',
  imports: [NgTemplateOutlet, MatIconModule, ContentTagsComponent],
  templateUrl: './fundraisers-page-template.component.html',
  styleUrl: './fundraisers-page-template.component.css',
})
export class FundraisersPageTemplateComponent {
  protected readonly imageFocus = imageFocus;
  readonly content = input.required<CmsPageContent>();

  protected readonly featured = computed<CmsAsideContent | undefined>(() => this.content().sections[0]);
  protected readonly others = computed(() => this.content().sections.slice(1));

  protected isExternal(url: string | undefined): boolean {
    return !!url && /^https?:\/\//i.test(url);
  }
}
