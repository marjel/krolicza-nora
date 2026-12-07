import { Component, input } from '@angular/core';

export interface ContentImageModel {
  src: string;
  alt: string;
  description?: string | null;
}

@Component({
  selector: 'app-content-media',
  templateUrl: './content-media.component.html',
  styleUrl: './content-media.component.css',
})
export class ContentMediaComponent {
  readonly image = input.required<ContentImageModel>();
  readonly imageSizeMode = input<'width' | 'height'>('width');
  readonly imageMaxSize = input<number | null | undefined>(null);
  readonly imageDescription = input<string | null | undefined>(null);

  protected description(): string {
    return this.imageDescription() || this.image().description || '';
  }
}
