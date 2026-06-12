import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';

import { AdminApiService, AdminAssetFolder } from '../../features/admin/admin/admin-api.service';
import { buildCmsHierarchy } from '../../features/admin/context-cms-editor/cms-hierarchy';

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
  folders?: AdminAssetFolder[];
}

@Component({
  selector: 'app-image-library-dialog',
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatSelectModule],
  templateUrl: './image-library-dialog.component.html',
})
export class ImageLibraryDialogComponent {
  private readonly adminApi = inject(AdminApiService);
  protected readonly data = inject<ImageLibraryDialogData>(MAT_DIALOG_DATA);
  protected readonly assets = signal([...this.data.assets]);
  protected readonly folderSlug = signal<string | null>(null);
  protected readonly uploading = signal(false);
  protected readonly folderOptions = buildCmsHierarchy(this.data.folders ?? []);

  protected upload(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.uploading.set(true);
    this.adminApi.uploadAsset(file, { name: file.name, alt: file.name, folderSlug: this.folderSlug() }).subscribe({
      next: (response: any) => {
        if (response?.asset) this.assets.update((assets) => [response.asset, ...assets]);
        this.uploading.set(false);
      },
      error: () => this.uploading.set(false),
    });
  }
}
