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
}

@Component({
  selector: 'app-content-aside',
  imports: [MatIconModule],
  template: `
    <aside class="content-aside">
      @if (content().image; as image) {
        <img [src]="image.src" [alt]="image.alt" />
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
    .content-aside img { width: 100%; height: 100%; min-height: 14rem; object-fit: cover; }
    .content-aside-copy { display: grid; gap: 1rem; align-content: center; padding: clamp(1rem, 1vw, 2rem); }
    .content-aside h2 { margin: 0; }
    .content-aside .secondary-action { justify-self: end; }
    @media (max-width: 720px) { .content-aside { grid-template-columns: 1fr; } }
  `,
})
export class ContentAsideComponent {
  readonly content = input.required<ContentAsideModel>();
}
