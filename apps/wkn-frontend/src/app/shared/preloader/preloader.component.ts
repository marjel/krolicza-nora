import { Component, computed, input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

export type PreloaderMode = 'page' | 'module' | 'image';

@Component({
  selector: 'app-preloader',
  imports: [MatProgressSpinnerModule],
  templateUrl: './preloader.component.html',
  styleUrl: './preloader.component.css',
})
export class PreloaderComponent {
  readonly mode = input<PreloaderMode>('module');
  readonly label = input('Ładowanie...');
  protected readonly diameter = computed(() => {
    if (this.mode() === 'page') return 72;
    if (this.mode() === 'image') return 44;
    return 56;
  });
}
