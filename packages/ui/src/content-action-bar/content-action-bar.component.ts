import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export interface ContentActionModel {
  label: string;
  url: string;
}

@Component({
  selector: 'app-content-action-bar',
  imports: [MatIconModule],
  templateUrl: './content-action-bar.component.html',
  styleUrl: './content-action-bar.component.css',
})
export class ContentActionBarComponent {
  readonly actions = input<ContentActionModel[]>([]);
  readonly align = input<'left' | 'right'>('left');

  /** Links to other sites (Facebook, pomagam.pl) open in a new tab. */
  protected isExternal(url: string): boolean {
    return /^https?:\/\//i.test(url);
  }
}
