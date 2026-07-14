import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { EMPTY, catchError, concatMap, finalize, from } from 'rxjs';

import { ConfirmationService } from '../../core/confirmation.service';
import { NotificationService } from '../../core/notification.service';
import { AdminApiService, AdminAsset, AdminAssetFolder } from '../../features/admin/admin/admin-api.service';
import { buildCmsHierarchy } from '../../features/admin/context-cms-editor/cms-hierarchy';

export type ImageLibraryItem = AdminAsset;

export interface ImageLibraryDialogData {
  title: string;
  assets: ImageLibraryItem[];
  folders?: AdminAssetFolder[];
  multiple?: boolean;
}

@Component({
  selector: 'app-image-library-dialog',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTooltipModule],
  templateUrl: './image-library-dialog.component.html',
})
export class ImageLibraryDialogComponent {
  private readonly adminApi = inject(AdminApiService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly dialogRef = inject(MatDialogRef<ImageLibraryDialogComponent>);
  private readonly notifications = inject(NotificationService);

  protected readonly data = inject<ImageLibraryDialogData>(MAT_DIALOG_DATA);
  protected readonly assets = signal([...this.data.assets]);
  protected readonly folderSlug = signal<string | null>(null);
  protected readonly uploading = signal(false);
  protected readonly uploadProgress = signal({ done: 0, total: 0 });
  protected readonly editingAssetId = signal<number | null>(null);
  protected readonly editedName = signal('');
  protected readonly savingAssetId = signal<number | null>(null);
  protected readonly deletingAssetId = signal<number | null>(null);
  protected readonly selectedIds = signal(new Set<number>());
  protected readonly selectedAssets = computed(() => this.assets().filter((asset) => this.selectedIds().has(asset.id)));
  protected readonly folderOptions = buildCmsHierarchy(this.data.folders ?? []);

  protected choose(asset: ImageLibraryItem): void {
    if (!this.data.multiple) {
      this.dialogRef.close(asset);
      return;
    }

    this.selectedIds.update((selected) => {
      const next = new Set(selected);
      if (next.has(asset.id)) next.delete(asset.id);
      else next.add(asset.id);
      return next;
    });
  }

  protected upload(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;

    this.uploading.set(true);
    this.uploadProgress.set({ done: 0, total: files.length });
    from(files).pipe(
      concatMap((file) => this.adminApi.uploadAsset(file, {
        name: file.name,
        alt: file.name,
        folderSlug: this.folderSlug(),
      }).pipe(
        catchError((error) => {
          this.notifications.error(`Nie udało się dodać pliku ${file.name}: ${this.errorMessage(error)}`);
          return EMPTY;
        }),
        finalize(() => this.uploadProgress.update((progress) => ({ ...progress, done: progress.done + 1 }))),
      )),
      finalize(() => this.uploading.set(false)),
    ).subscribe((response: any) => {
      const asset = response?.asset as ImageLibraryItem | undefined;
      if (asset) {
        this.assets.update((assets) => [asset, ...assets]);
        if (this.data.multiple) this.selectedIds.update((selected) => new Set(selected).add(asset.id));
      }
    });
  }

  protected uploadLabel(): string {
    const progress = this.uploadProgress();
    const current = Math.min(progress.done + 1, progress.total);
    return this.uploading() ? `Wysyłanie ${current}/${progress.total}...` : 'Dodaj z dysku';
  }

  protected selectLabel(asset: ImageLibraryItem): string {
    if (!this.data.multiple) return `Wybierz obraz ${asset.name}`;
    return `${this.selectedIds().has(asset.id) ? 'Odznacz' : 'Zaznacz'} obraz ${asset.name}`;
  }

  protected startRename(asset: ImageLibraryItem): void {
    this.editingAssetId.set(asset.id);
    this.editedName.set(asset.name);
  }

  protected cancelRename(): void {
    this.editingAssetId.set(null);
    this.editedName.set('');
  }

  protected saveRename(asset: ImageLibraryItem): void {
    const name = this.editedName().trim();
    if (!name || name === asset.name) {
      this.cancelRename();
      return;
    }

    this.savingAssetId.set(asset.id);
    this.adminApi.saveAsset({ ...asset, name }).pipe(finalize(() => this.savingAssetId.set(null))).subscribe({
      next: () => {
        this.assets.update((assets) => assets.map((item) => item.id === asset.id ? { ...item, name } : item));
        this.cancelRename();
        this.notifications.success('Nazwa obrazu została zmieniona.');
      },
      error: (error) => this.notifications.error(this.errorMessage(error)),
    });
  }

  protected deleteAsset(asset: ImageLibraryItem): void {
    this.confirmation.confirm({
      title: 'Usunąć obraz?',
      message: `Czy na pewno chcesz usunąć z galerii obraz „${asset.name}”?`,
      confirmLabel: 'Usuń',
      confirmIcon: 'delete',
    }).subscribe((confirmed) => {
      if (!confirmed) return;

      this.deletingAssetId.set(asset.id);
      this.adminApi.deleteAsset(asset.id).pipe(finalize(() => this.deletingAssetId.set(null))).subscribe({
        next: () => {
          this.assets.update((assets) => assets.filter((item) => item.id !== asset.id));
          this.selectedIds.update((selected) => {
            const next = new Set(selected);
            next.delete(asset.id);
            return next;
          });
          this.notifications.success('Obraz został usunięty z galerii.');
        },
        error: (error) => this.notifications.error(this.errorMessage(error)),
      });
    });
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) return error.error?.message || error.message || 'Wystąpił nieznany błąd.';
    return 'Wystąpił nieznany błąd.';
  }
}
