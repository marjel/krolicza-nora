import { Component, input } from '@angular/core';

export interface ContentTagModel {
  slug: string;
  label: string;
  group?: string | null;
}

@Component({
  selector: 'app-content-tags',
  templateUrl: './content-tags.component.html',
  styleUrl: './content-tags.component.css',
})
export class ContentTagsComponent {
  readonly tags = input<ContentTagModel[]>([]);
}
