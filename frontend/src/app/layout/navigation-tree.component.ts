import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTreeModule } from '@angular/material/tree';
import { RouterLink } from '@angular/router';

import { NavLink } from '../core/cms-content';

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

  protected readonly childrenAccessor = (node: NavLink) => node.children ?? [];
  protected readonly hasChild = (_: number, node: NavLink) => Boolean(node.children?.length);

  protected routePath(node: NavLink): string {
    return node.path.split('#')[0] || '/';
  }

  protected routeFragment(node: NavLink): string | undefined {
    return node.path.includes('#') ? node.path.split('#')[1] : undefined;
  }
}
