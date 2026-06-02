import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { UiPreferencesStore } from '../../core/ui-preferences.store';
import { ShellTextService } from '../shell-text.service';

@Component({
  selector: 'app-accessibility-panel',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './accessibility-panel.component.html',
  styleUrl: './accessibility-panel.component.css',
})
export class AccessibilityPanelComponent {
  protected readonly ui = inject(UiPreferencesStore);
  protected readonly text = inject(ShellTextService).text;
  protected readonly isOpen = signal(false);

  protected toggle(): void {
    this.isOpen.update((value) => !value);
  }
}
