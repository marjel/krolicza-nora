import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { CmsAsideContent } from '../../core/cms-content';

@Component({
  selector: 'app-content-aside',
  imports: [MatIconModule],
  templateUrl: './content-aside.component.html',
  styleUrl: './content-aside.component.css',
})
export class ContentAsideComponent {
  readonly content = input.required<CmsAsideContent>();
} 
