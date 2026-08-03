import { Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';

@Component({
  selector: 'app-wkn-surface-card',
  imports: [MatCardModule],
  template: '<mat-card appearance="outlined"><ng-content /></mat-card>',
  styleUrl: './surface-card.component.css',
})
export class SurfaceCardComponent {}
