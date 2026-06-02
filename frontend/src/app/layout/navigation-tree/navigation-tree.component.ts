import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTreeModule } from '@angular/material/tree';
import { RouterLink } from '@angular/router';

import { NavLink } from '../../core/cms-content';

@Component({
  selector: 'app-navigation-tree',
  imports: [MatButtonModule, MatIconModule, MatTreeModule, RouterLink],
  templateUrl: './navigation-tree.component.html',
  styleUrl: './navigation-tree.component.css',
})
export class NavigationTreeComponent {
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
