import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, catchError, of, switchMap } from 'rxjs';

import { AdminApiService } from '../../features/admin/admin/admin-api.service';
import { buildCmsHierarchy } from '../../features/admin/context-cms-editor/cms-hierarchy';
import {
  RichTextLinkDialogComponent,
  RichTextLinkDialogResult,
} from './rich-text-link-dialog.component';

@Injectable({ providedIn: 'root' })
export class RichTextLinkService {
  private readonly adminApi = inject(AdminApiService);
  private readonly dialog = inject(MatDialog);

  open(): Observable<RichTextLinkDialogResult | undefined> {
    return this.adminApi.getSnapshot().pipe(
      catchError(() => of({ menuItems: [] })),
      switchMap((snapshot) => this.dialog.open<RichTextLinkDialogComponent, any, RichTextLinkDialogResult>(
        RichTextLinkDialogComponent,
        {
          data: {
            options: buildCmsHierarchy(snapshot.menuItems.filter((item) => item.area === 'MAIN')),
          },
          width: 'min(40rem, 96vw)',
          maxWidth: '96vw',
        },
      ).afterClosed()),
    );
  }
}
