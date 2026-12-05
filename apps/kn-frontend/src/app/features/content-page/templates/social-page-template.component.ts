import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ContentTagsComponent } from '@krolicza-nora/ui';

import { CmsPageContent } from '../../../core/cms-content';
import { socialProfilesFrom } from '../../../core/social-profiles';
import { SocialIconComponent } from '../../../shared/social-icon/social-icon.component';

/** "Media społecznościowe": the CMS intro text followed by one tile per CMS section (a profile). */
@Component({
  selector: 'app-social-page-template',
  imports: [MatIconModule, ContentTagsComponent, SocialIconComponent],
  templateUrl: './social-page-template.component.html',
  styleUrl: './social-page-template.component.css',
})
export class SocialPageTemplateComponent {
  readonly content = input.required<CmsPageContent>();
  protected readonly profiles = computed(() => socialProfilesFrom(this.content().sections));
}
