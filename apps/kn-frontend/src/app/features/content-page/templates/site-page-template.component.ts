import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ContentAsideComponent } from '@krolicza-nora/ui';

import { CmsPageContent } from '../../../core/cms-content';

@Component({
  selector: 'app-site-page-template',
  imports: [MatIconModule, ContentAsideComponent],
  template: `
    <section class="content-band page-intro">
      <p class="eyebrow">{{ content().eyebrow }}</p>
      <h1>{{ content().title }}</h1>
      <div class="page-main-layout" [class.has-right-block]="content().rightBlock">
        <div class="page-main-block" [class]="'image-' + (content().main?.imageAlign || 'top')">
          @if (content().main?.image; as image) {
            <img [src]="image.src" [alt]="image.alt" [class.has-size-limit]="content().main?.imageMaxSize" [style.max-width.px]="content().main?.imageSizeMode === 'width' ? content().main?.imageMaxSize : null" [style.max-height.px]="content().main?.imageSizeMode === 'height' ? content().main?.imageMaxSize : null" />
          }
          <div class="page-main-copy">
            <div class="rich-content" [innerHTML]="content().main?.body || content().body"></div>
            @if (content().main?.buttons?.length) {
              <div class="content-actions">
                @for (button of content().main?.buttons; track button.url + button.label) {
                  <a class="secondary-action" [href]="button.url"><span>{{ button.label }}</span><mat-icon aria-hidden="true">chevron_right</mat-icon></a>
                }
              </div>
            }
          </div>
        </div>
        @if (content().rightBlock; as rightBlock) {
          <app-content-aside class="page-right-block" [content]="rightBlock" />
        }
      </div>
    </section>

    @if (content().sections.length) {
      <section class="content-band content-aside-grid">
        @for (section of content().sections; track section.key) {
          <app-content-aside [content]="section" />
        }
      </section>
    }
  `,
  styles: `
    .page-main-layout { display: grid; gap: clamp(1rem, 2vw, 2rem); margin-top: 2rem; }
    .page-main-layout.has-right-block { grid-template-columns: minmax(0, 7fr) minmax(16rem, 3fr); }
    .page-main-block { display: grid; gap: 1.25rem; min-width: 0; }
    .page-main-block.image-left, .page-main-block.image-right { grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); }
    .page-main-block.image-right img, .page-main-block.image-bottom img { order: 2; }
    .page-main-block img { width: 100%; height: auto; justify-self: center; object-fit: contain; }
    .page-main-block img.has-size-limit { width: auto; max-width: 100%; }
    .content-actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 1.25rem; }
    .page-right-block { min-width: 0; border: var(--line-card); }
    @media (max-width: 720px) {
      .page-main-layout.has-right-block, .page-main-block.image-left, .page-main-block.image-right { grid-template-columns: 1fr; }
      .page-main-block.image-left img, .page-main-block.image-right img { order: 0; }
    }
  `,
})
export class SitePageTemplateComponent {
  readonly content = input.required<CmsPageContent>();
}
