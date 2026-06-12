import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { UiPreferencesStore } from '../../../core/ui-preferences.store';

@Component({
  selector: 'app-accessibility-page',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './accessibility.page.html',
})
export class AccessibilityPage { protected readonly ui = inject(UiPreferencesStore); }
