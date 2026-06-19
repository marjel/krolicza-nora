import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ContentAsideComponent } from '@krolicza-nora/ui';

import { CmsPageContent } from '../../../core/cms-content';

@Component({
  selector: 'app-site-page-template',
  imports: [MatIconModule, ContentAsideComponent],
  template: `
    <section class="content-band page-heading">
      <p class="eyebrow">{{ content().eyebrow }}</p>
      <h1>{{ content().title }}</h1>
    </section>

    <section class="content-band page-content">
      <div class="page-main-layout" [class.has-right-block]="content().rightBlock">
        <div class="page-main-block" [class]="'image-' + normalizedImageAlign()">
          @if (content().main?.image; as image) {
            <div class="content-image-frame">
              <img [src]="image.src" [alt]="image.alt" [class.has-size-limit]="content().main?.imageMaxSize" [style.max-width.px]="content().main?.imageSizeMode === 'width' ? content().main?.imageMaxSize : null" [style.max-height.px]="content().main?.imageSizeMode === 'height' ? content().main?.imageMaxSize : null" />
            </div>
          }
          <div class="page-main-copy">
            <div class="rich-content" [innerHTML]="content().main?.body || content().body"></div>
            @if (content().main?.buttons?.length) {
              <div class="content-actions" [class.align-right]="content().main?.buttonsAlign === 'right'">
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
    :host { display: block; min-width: 0; }
    .page-heading { padding-bottom: 0; }
    .page-content { width: 100%; max-width: none; padding-top: 2rem; }
    .page-main-layout { display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(1rem, 2vw, 2rem); width: 100%; max-width: none; }
    .page-main-layout.has-right-block { grid-template-columns: minmax(0, 7fr) minmax(0, 3fr); }
    .page-main-block { display: grid; gap: 1.25rem; min-width: 0; width: 100%; align-content: start; }
    .page-main-block.image-left, .page-main-block.image-right { grid-template-columns: minmax(0, auto) minmax(0, 1fr); align-items: start; }
    .page-main-block.image-right .content-image-frame { order: 2; }
    .page-main-block.image-top-left .content-image-frame { justify-self: start; }
    .page-main-block.image-top-right .content-image-frame { justify-self: end; }
    .content-image-frame { min-width: 0; padding: clamp(.4rem, .8vw, .75rem); border-style: dotted; border-width: 1px; border-color: var(--line-minor); }
    .page-main-block img { display: block; width: 100%; height: auto; justify-self: center; object-fit: contain; }
    .page-main-block img.has-size-limit { width: auto; max-width: 100%; }
    .content-actions { display: flex; flex-wrap: wrap; gap: .75rem; justify-content: flex-start; border-top: var(--line-major); padding-top: 1rem; margin-top: 1.25rem; }
    .content-actions.align-right { justify-content: flex-end; }
    .page-right-block { display: block; min-width: 0; width: 100%; align-self: start; }
    @media (max-width: 720px) {
      .page-main-layout.has-right-block, .page-main-block.image-left, .page-main-block.image-right { grid-template-columns: 1fr; }
      .page-main-block.image-left .content-image-frame, .page-main-block.image-right .content-image-frame { order: 0; }
    }
  `,
})
export class SitePageTemplateComponent {
  readonly content = input.required<CmsPageContent>();

  protected normalizedImageAlign(): string {
    const alignment = this.content().main?.imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }
}
