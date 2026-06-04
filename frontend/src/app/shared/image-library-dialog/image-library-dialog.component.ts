import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface ImageLibraryItem {
  id: number;
  name: string;
  src: string;
  alt?: string | null;
  folderSlug?: string | null;
}

export interface ImageLibraryDialogData {
  title: string;
  assets: ImageLibraryItem[];
}

@Component({
  selector: 'app-image-library-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule],
  templateUrl: './image-library-dialog.component.html',
})
export class ImageLibraryDialogComponent {
  protected readonly data = inject<ImageLibraryDialogData>(MAT_DIALOG_DATA);
}
