import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import { ConfirmationService } from '../../../core/confirmation.service';
import { CmsRefreshService } from '../../../core/cms-refresh.service';
import { NotificationService } from '../../../core/notification.service';
import { AdminAdoptionListing, AdminApiService, AdminMenuItem, AdminOrganization, AdminPage } from '../admin/admin-api.service';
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
    // Admin screens and individual petitions are edited in their own panels;
    // the list page /dzialania/petycje itself stays a CMS page.
    return (
      !['/konto', '/dostepnosc'].includes(cleanPath) &&
      cleanPath !== '/admin' &&
      !cleanPath.startsWith('/admin/') &&
      !cleanPath.startsWith('/dzialania/petycje/') &&
      !cleanPath.startsWith('__')
    );
  }

  canDelete(path: string): boolean {
    return this.canManage(path) && ![
      '/',
      '/misja',
      '/fundacja',
      '/fundacja/cel',
      '/fundacja/statut',
      '/fundacja/dane',
      '/media-spolecznosciowe',
      '/pilna-pomoc',
      '/kontakt',
      '/blog',
      '/adopcje',
      '/adopcje/kroliczki',
      '/adopcje/mapa',
      '/adopcje/kreator-opiekuna',
    ].includes(cleanCmsPath(path));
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
          const menuItem = snapshot.menuItems.find((item) => cleanCmsPath(item.path) === cleanCmsPath(path));
          if (!menuItem) {
            this.notifications.error('Nie znaleziono zawartości do usunięcia.');
            return;
          }

          this.confirmMenuDelete(menuItem);
          return;
        }

        const label = this.entityLabel(entity.value);
        this.confirmation.confirm({
          title: 'Usunąć zawartość?',
          message: `Czy na pewno chcesz usunąć „${label}”? Tej operacji nie można cofnąć.`,
          confirmLabel: 'Usuń',
          confirmIcon: 'delete',
        }).subscribe((confirmed) => {
          if (!confirmed) return;

          const request = entity.kind === 'adoption'
            ? this.adminApi.deleteAdoptionListing((entity.value as AdminAdoptionListing).slug)
            : entity.kind === 'organization'
              ? this.adminApi.deleteOrganization((entity.value as AdminOrganization).slug)
              : this.adminApi.deletePage((entity.value as AdminPage).slug);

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

  private entityLabel(entity: AdminPage | AdminAdoptionListing | AdminOrganization): string {
    if ('rabbits' in entity) return entity.title || entity.slug;
    if ('name' in entity) return entity.name || entity.slug;
    return entity.translations['pl']?.title || entity.slug;
  }

  private confirmMenuDelete(menuItem: AdminMenuItem): void {
    const label = menuItem.translations['pl']?.label || menuItem.label;

    this.confirmation.confirm({
      title: 'Usunąć pozycję menu?',
      message: `Czy na pewno chcesz usunąć „${label}” z menu? Tej operacji nie można cofnąć.`,
      confirmLabel: 'Usuń',
      confirmIcon: 'delete',
    }).subscribe((confirmed) => {
      if (!confirmed) return;

      this.adminApi.deleteMenuItem(menuItem.path).subscribe({
        next: () => {
          this.refresh.notifyContentChanged();
          this.notifications.success(`Usunięto „${label}” z menu.`);
        },
        error: () => this.notifications.error(`Nie udało się usunąć „${label}” z menu.`),
      });
    });
  }
}
