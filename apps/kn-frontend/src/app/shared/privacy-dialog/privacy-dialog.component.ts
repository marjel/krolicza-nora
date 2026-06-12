import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface PrivacyDialogData {
  close: string;
  content: string;
  title: string;
}

@Component({
  selector: 'app-privacy-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule],
  templateUrl: './privacy-dialog.component.html',
})
export class PrivacyDialogComponent {
  protected readonly data = inject<PrivacyDialogData>(MAT_DIALOG_DATA);
}
