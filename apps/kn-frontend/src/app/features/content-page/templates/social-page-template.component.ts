import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ContentTagsComponent } from '@krolicza-nora/ui';

import { CmsPageContent } from '../../../core/cms-content';
import { FOUNDATION_SOCIAL_PROFILES } from '../../../core/social-links';

/** "Media społecznościowe": the CMS intro text followed by tiles for the foundation's profiles. */
@Component({
  selector: 'app-social-page-template',
  imports: [MatIconModule, ContentTagsComponent],
  templateUrl: './social-page-template.component.html',
  styleUrl: './social-page-template.component.css',
})
export class SocialPageTemplateComponent {
  readonly content = input.required<CmsPageContent>();
  protected readonly profiles = FOUNDATION_SOCIAL_PROFILES;
}
