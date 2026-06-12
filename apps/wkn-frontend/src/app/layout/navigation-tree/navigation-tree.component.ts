import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTreeModule } from '@angular/material/tree';
import { RouterLink } from '@angular/router';

import { NavLink } from '../../core/cms-content';
import { AuthStore } from '../../core/auth.store';
import { ContextCmsEditorService } from '../../features/admin/context-cms-editor/context-cms-editor.service';
import { AdminApiService } from '../../features/admin/admin/admin-api.service';
import { CmsRefreshService } from '../../core/cms-refresh.service';
import { NotificationService } from '../../core/notification.service';

@Component({
  selector: 'app-navigation-tree',
  imports: [MatButtonModule, MatIconModule, MatTreeModule, RouterLink],
  templateUrl: './navigation-tree.component.html',
  styleUrl: './navigation-tree.component.css',
})
export class NavigationTreeComponent {
  protected readonly auth = inject(AuthStore);
  protected readonly cmsEditor = inject(ContextCmsEditorService);
  private readonly adminApi = inject(AdminApiService);
  private readonly cmsRefresh = inject(CmsRefreshService);
  private readonly notifications = inject(NotificationService);
  protected readonly editingPath = signal<string | null>(null);
  protected readonly editedLabel = signal('');
  @Input({ required: true }) nodes: NavLink[] = [];
  @Input() toggleLabel = 'Przełącz kategorię';
  @Output() navigate = new EventEmitter<void>();
  @Output() action = new EventEmitter<string>();

  protected readonly childrenAccessor = (node: NavLink) => node.children ?? [];
  protected readonly hasChild = (_: number, node: NavLink) => Boolean(node.children?.length);

  protected routePath(node: NavLink): string {
    return node.path.split('#')[0] || '/';
  }

  protected routeFragment(node: NavLink): string | undefined {
    return node.path.includes('#') ? node.path.split('#')[1] : undefined;
  }

  protected activateNode(node: NavLink, event: Event): void {
    if (!node.path.startsWith('__')) {
      this.navigate.emit();
      return;
    }

    event.preventDefault();
    this.action.emit(node.path);
  }

  protected addKind(node: NavLink): 'page' | 'category' {
    return node.path === '/sklep' || node.path.startsWith('/sklep/kategoria/') ? 'category' : 'page';
  }

  protected stopAdminAction(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
  }

  protected startLabelEdit(node: NavLink, event: Event): void {
    this.stopAdminAction(event);
    this.editedLabel.set(node.label);
    this.editingPath.set(node.path);
  }

  protected editNode(node: NavLink, event: Event): void {
    if (node.path.startsWith('/sklep/kategoria/')) {
      this.stopAdminAction(event);
      this.cmsEditor.openEdit(node.path);
      return;
    }

    this.startLabelEdit(node, event);
  }

  protected cancelLabelEdit(event: Event): void {
    this.stopAdminAction(event);
    this.editingPath.set(null);
    this.editedLabel.set('');
  }

  protected updateEditedLabel(event: Event): void {
    this.editedLabel.set((event.target as HTMLInputElement).value);
  }

  protected saveLabel(node: NavLink, event: Event): void {
    this.stopAdminAction(event);
    const label = this.editedLabel().trim();
    if (!label) return;

    if (node.path.startsWith('/sklep/kategoria/')) {
      const slug = node.path.split('/').at(-1) ?? '';
      this.adminApi.getSnapshot().subscribe({
        next: (snapshot) => {
          const category = snapshot.categories.find((entry) => entry.slug === slug);
          if (!category) {
            this.notifications.error('Nie znaleziono kategorii sklepu.');
            return;
          }

          this.adminApi.saveCategory({
            ...category,
            label,
            translations: {
              ...category.translations,
              pl: { ...category.translations['pl'], label },
            },
          }).subscribe({
            next: () => {
              node.label = label;
              this.editingPath.set(null);
              this.cmsRefresh.notifyContentChanged();
              this.notifications.success('Zaktualizowano nazwę kategorii.');
            },
            error: () => this.notifications.error('Nie udało się zaktualizować nazwy kategorii.'),
          });
        },
        error: () => this.notifications.error('Nie udało się pobrać danych sklepu.'),
      });
      return;
    }

    this.adminApi.updateMenuItemLabel(node.path, label).subscribe({
      next: () => {
        node.label = label;
        this.editingPath.set(null);
        this.cmsRefresh.notifyContentChanged();
        this.notifications.success('Zaktualizowano nazwę elementu menu.');
      },
      error: () => this.notifications.error('Nie udało się zaktualizować nazwy elementu menu.'),
    });
  }

  protected toggleExclusive(tree: { collapse: (node: NavLink) => void; expand: (node: NavLink) => void; isExpanded: (node: NavLink) => boolean }, node: NavLink): void {
    if (tree.isExpanded(node)) {
      tree.collapse(node);
      return;
    }

    this.collapseSiblings(tree, this.findSiblings(this.nodes, node) ?? this.nodes, node);
    tree.expand(node);
  }

  private collapseSiblings(tree: { collapse: (node: NavLink) => void }, siblings: NavLink[], activeNode: NavLink): void {
    siblings.filter((node) => node !== activeNode).forEach((node) => this.collapseBranch(tree, node));
  }

  private collapseBranch(tree: { collapse: (node: NavLink) => void }, node: NavLink): void {
    tree.collapse(node);
    node.children?.forEach((child) => this.collapseBranch(tree, child));
  }

  private findSiblings(siblings: NavLink[], activeNode: NavLink): NavLink[] | undefined {
    if (siblings.includes(activeNode)) {
      return siblings;
    }

    for (const sibling of siblings) {
      const nestedSiblings = sibling.children ? this.findSiblings(sibling.children, activeNode) : undefined;
      if (nestedSiblings) {
        return nestedSiblings;
      }
    }

    return undefined;
  }
}
