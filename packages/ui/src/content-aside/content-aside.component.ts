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
  imageAlign?: 'top' | 'bottom' | 'left' | 'right';
  imageSizeMode?: 'width' | 'height';
  imageMaxSize?: number | null;
}

@Component({
  selector: 'app-content-aside',
  imports: [MatIconModule],
  template: `
    <aside class="content-aside" [class]="'image-' + (content().imageAlign || 'top')">
      @if (content().image; as image) {
        <img [src]="image.src" [alt]="image.alt" [class.has-size-limit]="content().imageMaxSize" [style.max-width.px]="content().imageSizeMode === 'width' ? content().imageMaxSize : null" [style.max-height.px]="content().imageSizeMode === 'height' ? content().imageMaxSize : null" />
      }
      <div class="content-aside-copy">
        @if (content().icon) {
          <mat-icon aria-hidden="true">{{ content().icon }}</mat-icon>
        }
        <h2>{{ content().title }}</h2>
        <div class="rich-content" [innerHTML]="content().body"></div>
        @if (content().linkUrl) {
          <a class="secondary-action" [href]="content().linkUrl">
            <span>{{ content().linkLabel || 'Więcej' }}</span>
            <mat-icon aria-hidden="true">chevron_right</mat-icon>
          </a>
        }
        @if (content().buttons?.length) {
          <div class="content-actions">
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
    .content-aside {
      display: grid;
      grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr);
      border: var(--line-card);
      background: var(--color-card);
    }
    .content-aside img { width: 100%; height: 100%; min-height: 14rem; object-fit: cover; justify-self: center; }
    .content-aside img.has-size-limit { width: auto; height: auto; min-height: 0; max-width: 100%; object-fit: contain; align-self: center; }
    .content-aside.image-top, .content-aside.image-bottom { grid-template-columns: 1fr; }
    .content-aside.image-bottom img { order: 2; }
    .content-aside.image-right img { order: 2; }
    .content-aside-copy { display: grid; gap: 1rem; align-content: center; padding: clamp(1rem, 1vw, 2rem); }
    .content-aside h2 { margin: 0; }
    .content-aside .secondary-action { justify-self: end; }
    .content-actions { display: flex; flex-wrap: wrap; gap: .75rem; justify-content: flex-end; }
    @media (max-width: 720px) {
      .content-aside { grid-template-columns: 1fr; }
      .content-aside.image-left img, .content-aside.image-right img { order: 0; }
    }
  `,
})
export class ContentAsideComponent {
  readonly content = input.required<ContentAsideModel>();
}
