import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { CmsAsideContent, imageFocus } from '../../core/cms-content';

@Component({
  selector: 'app-content-aside',
  imports: [MatIconModule],
  templateUrl: './content-aside.component.html',
  styleUrl: './content-aside.component.css',
})
export class ContentAsideComponent {
  protected readonly imageFocus = imageFocus;
  readonly content = input.required<CmsAsideContent>();
} 
