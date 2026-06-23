import { Component, input, output } from '@angular/core';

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
  readonly selectable = input(false);
  readonly selectedSlugs = input<string[]>([]);
  readonly showSelectAll = input(false);
  readonly selectAllLabel = input('Wszystkie');
  readonly tagToggle = output<string>();
  readonly selectAll = output<void>();

  protected isSelected(slug: string): boolean {
    return this.selectedSlugs().includes(slug);
  }
}
