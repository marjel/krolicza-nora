import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, catchError, of, switchMap } from 'rxjs';

import { AdminApiService } from '../../features/admin/admin/admin-api.service';
import { ImageLibraryDialogComponent, ImageLibraryItem } from './image-library-dialog.component';

@Injectable({ providedIn: 'root' })
export class ImageLibraryService {
  private readonly adminApi = inject(AdminApiService);
  private readonly dialog = inject(MatDialog);

  open(title = 'Biblioteka obrazów'): Observable<ImageLibraryItem | undefined> {
    return this.adminApi.getSnapshot().pipe(
      catchError(() => of({ assets: [], assetFolders: [] })),
      switchMap((snapshot) => this.dialog.open<ImageLibraryDialogComponent, any, ImageLibraryItem>(
        ImageLibraryDialogComponent,
        {
          data: { title, assets: snapshot.assets, folders: snapshot.assetFolders },
          width: 'min(72rem, 96vw)',
          maxWidth: '96vw',
          panelClass: 'image-library-dialog-panel',
        },
      ).afterClosed()),
    );
  }
}
