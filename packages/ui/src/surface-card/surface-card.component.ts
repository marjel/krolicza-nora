import { Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';

@Component({
  selector: 'app-surface-card',
  imports: [MatCardModule],
  template: '<mat-card appearance="outlined"><ng-content /></mat-card>',
  styles: `
    :host { display: block; min-width: 0; }
    .mat-mdc-card {
      min-width: 0;
      max-width: 100%;
      height: 100%;
      overflow: hidden;
      border: var(--line-card);
      background: var(--color-card);
      color: var(--color-text);
      padding: 1.25rem;
    }
  `,
})
export class SurfaceCardComponent {}
