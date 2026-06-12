import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import { ConfirmationService } from '../../../core/confirmation.service';
import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { NotificationService } from '../../../core/notification.service';
import { AdminApiService, AdminCategory, AdminPage, AdminProduct } from '../admin/admin-api.service';
import { CmsEditorDialogData, CmsEntityKind, cleanCmsPath, defaultKindForPath, resolveCmsEntity } from './cms-context.models';

@Injectable({ providedIn: 'root' })
export class ContextCmsEditorService {
  private readonly adminApi = inject(AdminApiService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  private readonly refresh = inject(CmsRefreshService);

  canManage(path: string): boolean {
    const cleanPath = cleanCmsPath(path);
    return !['/konto', '/dostepnosc', '/zamowienie', '/koszyk', '/admin'].includes(cleanPath) && !cleanPath.startsWith('__');
  }

  canDelete(path: string): boolean {
    return this.canManage(path) && !['/', '/sklep', '/blog'].includes(cleanCmsPath(path));
  }

  openAdd(path: string, kind = defaultKindForPath(path)): void {
    this.open({ mode: 'add', path, kind });
  }

  openEdit(path: string): void {
    this.open({ mode: 'edit', path });
  }

  delete(path: string): void {
    this.adminApi.getSnapshot().subscribe({
      next: (snapshot) => {
        const entity = resolveCmsEntity(snapshot, path);
        if (!entity.value) {
          this.notifications.error('Nie znaleziono zawartości do usunięcia.');
          return;
        }

        const label = this.entityLabel(entity.value);
        this.confirmation.confirm({
          title: 'Usunąć zawartość?',
          message: `Czy na pewno chcesz usunąć „${label}”? Tej operacji nie można cofnąć.`,
        }).subscribe((confirmed) => {
          if (!confirmed) return;

          const request = entity.kind === 'page'
            ? this.adminApi.deletePage((entity.value as AdminPage).slug)
            : entity.kind === 'category'
              ? this.adminApi.deleteCategory((entity.value as AdminCategory).slug)
              : this.adminApi.deleteProduct((entity.value as AdminProduct).sku);

          request.subscribe({
            next: () => {
              this.refresh.notifyContentChanged();
              this.notifications.success(`Usunięto „${label}”.`);
            },
            error: () => this.notifications.error(`Nie udało się usunąć „${label}”.`),
          });
        });
      },
      error: () => this.notifications.error('Nie udało się pobrać danych CMS.'),
    });
  }

  private open(data: CmsEditorDialogData): void {
    void import('./cms-editor-dialog.component').then(({ CmsEditorDialogComponent }) => {
      if (this.dialog.getDialogById('context-cms-editor')) {
        return;
      }

      this.dialog.open(CmsEditorDialogComponent, {
        id: 'context-cms-editor',
        data,
        panelClass: 'cms-fullscreen-dialog',
        width: '100vw',
        height: '100vh',
        maxWidth: '100vw',
        maxHeight: '100vh',
        autoFocus: 'first-tabbable',
        restoreFocus: true,
      });
    });
  }

  private entityLabel(entity: AdminPage | AdminCategory | AdminProduct): string {
    if ('sku' in entity) return entity.translations['pl']?.name || entity.name;
    if ('parentId' in entity) return entity.translations['pl']?.label || entity.label;
    return entity.translations['pl']?.title || entity.slug;
  }
}
