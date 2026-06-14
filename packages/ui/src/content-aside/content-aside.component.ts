import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export interface ContentAsideModel {
  key?: string;
  icon?: string | null;
  title: string;
  body: string;
  linkLabel?: string;
  linkUrl?: string;
  image?: { src: string; alt: string } | null;
  buttons?: Array<{ label: string; url: string }>;
  imageAlign?: 'top' | 'top_left' | 'top_right' | 'left' | 'right';
  imageSizeMode?: 'width' | 'height';
  imageMaxSize?: number | null;
  buttonsAlign?: 'left' | 'right';
}

@Component({
  selector: 'app-content-aside',
  imports: [MatIconModule],
  template: `
    <aside class="content-aside" [class]="'image-' + normalizedImageAlign()">
      @if (content().image; as image) {
        <div class="content-image-frame">
          <img [src]="image.src" [alt]="image.alt" [class.has-size-limit]="content().imageMaxSize" [style.max-width.px]="content().imageSizeMode === 'width' ? content().imageMaxSize : null" [style.max-height.px]="content().imageSizeMode === 'height' ? content().imageMaxSize : null" />
        </div>
      }
      <div class="content-aside-copy">
        @if (content().icon) {
          <mat-icon aria-hidden="true">{{ content().icon }}</mat-icon>
        }
        <h2>{{ content().title }}</h2>
        <div class="rich-content" [innerHTML]="content().body"></div>
        @if (content().linkUrl || content().buttons?.length) {
          <div class="content-actions" [class.align-right]="content().buttonsAlign === 'right'">
            @if (content().linkUrl) {
              <a class="secondary-action" [href]="content().linkUrl">
                <span>{{ content().linkLabel || 'Więcej' }}</span>
                <mat-icon aria-hidden="true">chevron_right</mat-icon>
              </a>
            }
            @for (button of content().buttons; track button.url + button.label) {
              <a class="secondary-action" [href]="button.url">
                <span>{{ button.label }}</span>
                <mat-icon aria-hidden="true">chevron_right</mat-icon>
              </a>
            }
          </div>
        }
      </div>
    </aside>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
      width: 100%;
      container-type: inline-size;
    }
    .content-aside {
      display: grid;
      grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr);
      gap: clamp(.75rem, 1.5vw, 1.25rem);
      align-content: start;
      min-width: 0;
      width: 100%;
      overflow: hidden;
      border: var(--line-card);
      background: transparent;
      padding: clamp(.75rem, 1.5vw, 1.25rem);
    }
    .content-image-frame {
      display: grid;
      min-width: 0;
      width: 100%;
      max-width: 100%;
      overflow: hidden;
      padding: clamp(.4rem, .8vw, .75rem);
      align-self: start;
    }
    .content-aside img {
      display: block;
      width: 100%;
      max-width: 100%;
      height: auto;
      object-fit: contain;
      justify-self: center;
    }
    .content-aside img.has-size-limit { width: auto; max-width: 100%; }
    .content-aside.image-top-left, .content-aside.image-top-right { grid-template-columns: 1fr; }
    .content-aside.image-top-left .content-image-frame { justify-self: start; }
    .content-aside.image-top-right .content-image-frame { justify-self: end; }
    .content-aside.image-right .content-image-frame { order: 2; }
    .content-aside-copy { display: grid; gap: 1rem; align-content: start; min-width: 0; }
    .content-aside h2 { margin: 0; }
    .content-actions { display: flex; flex-wrap: wrap; gap: .75rem; justify-content: flex-start; width: 100%; border-top: var(--line-major); padding-top: 1rem; margin-top: .25rem; }
    .content-actions.align-right { justify-content: flex-end; }
    @container (max-width: 34rem) {
      .content-aside,
      .content-aside.image-left,
      .content-aside.image-right {
        grid-template-columns: minmax(0, 1fr);
      }
      .content-aside.image-left .content-image-frame,
      .content-aside.image-right .content-image-frame {
        order: 0;
      }
    }
    @media (max-width: 720px) {
      .content-aside { grid-template-columns: 1fr; }
      .content-aside.image-left .content-image-frame, .content-aside.image-right .content-image-frame { order: 0; }
    }
  `,
})
export class ContentAsideComponent {
  readonly content = input.required<ContentAsideModel>();

  protected normalizedImageAlign(): string {
    const alignment = this.content().imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }
}
