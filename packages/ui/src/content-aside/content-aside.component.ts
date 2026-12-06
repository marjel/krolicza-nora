import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { ContentActionBarComponent, ContentActionModel } from '../content-action-bar/content-action-bar.component';
import { ContentMediaComponent } from '../content-media/content-media.component';
import { ContentTagModel, ContentTagsComponent } from '../content-tags/content-tags.component';

export interface ContentAsideModel {
  key?: string;
  icon?: string | null;
  title: string;
  titleUrl?: string;
  meta?: string | null;
  body: string;
  linkLabel?: string;
  linkUrl?: string;
  image?: { src: string; alt: string; description?: string | null } | null;
  imageDescription?: string | null;
  buttons?: Array<{ label: string; url: string }>;
  imageAlign?: 'top' | 'top_left' | 'top_right' | 'left' | 'right';
  imageSizeMode?: 'width' | 'height';
  imageMaxSize?: number | null;
  buttonsAlign?: 'left' | 'right';
  tags?: ContentTagModel[];
}

@Component({
  selector: 'app-content-aside',
  imports: [MatIconModule, ContentActionBarComponent, ContentMediaComponent, ContentTagsComponent],
  templateUrl: './content-aside.component.html',
  styleUrl: './content-aside.component.css',
})
export class ContentAsideComponent {
  readonly content = input.required<ContentAsideModel>();

  /** The API stores the section key as the title when none was given; never show it. */
  protected title(): string {
    const { title, key } = this.content();
    return title && title !== key && !/^section-\d+$/.test(title) ? title : '';
  }

  protected normalizedImageAlign(): string {
    const alignment = this.content().imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }

  protected actions(): ContentActionModel[] {
    const content = this.content();
    const actions = [...(content.buttons ?? [])];

    if (content.linkUrl) {
      actions.unshift({ label: content.linkLabel || 'Więcej', url: content.linkUrl });
    }

    return actions;
  }
}
