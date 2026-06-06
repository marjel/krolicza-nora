import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatTreeModule } from '@angular/material/tree';

import { CategoryNode } from '../../core/cms-content';

@Component({
  selector: 'app-product-category-filter-tree',
  imports: [MatButtonModule, MatCheckboxModule, MatIconModule, MatTreeModule],
  templateUrl: './product-category-filter-tree.component.html',
  styleUrl: './product-category-filter-tree.component.css',
})
export class ProductCategoryFilterTreeComponent implements OnChanges {
  @Input({ required: true }) nodes: CategoryNode[] = [];
  @Output() selectionChange = new EventEmitter<string[]>();

  protected readonly childrenAccessor = (node: CategoryNode) => node.children ?? [];
  protected readonly hasChild = (_: number, node: CategoryNode) => Boolean(node.children?.length);
  protected readonly selectedSlugs = new Set<string>();

  ngOnChanges(): void {
    this.selectedSlugs.clear();
    this.nodes.forEach((node) => this.setBranchSelection(node, true));
  }

  protected isChecked(node: CategoryNode): boolean {
    return this.branchSlugs(node).every((slug) => this.selectedSlugs.has(slug));
  }

  protected isIndeterminate(node: CategoryNode): boolean {
    const branch = this.branchSlugs(node);
    const selectedCount = branch.filter((slug) => this.selectedSlugs.has(slug)).length;
    return selectedCount > 0 && selectedCount < branch.length;
  }

  protected toggleNode(node: CategoryNode, checked: boolean): void {
    this.setBranchSelection(node, checked);
    this.emitSelection();
  }

  protected toggleExclusive(
    tree: { collapse: (node: CategoryNode) => void; expand: (node: CategoryNode) => void; isExpanded: (node: CategoryNode) => boolean },
    node: CategoryNode,
  ): void {
    if (tree.isExpanded(node)) {
      tree.collapse(node);
      return;
    }

    this.collapseSiblings(tree, this.findSiblings(this.nodes, node) ?? this.nodes, node);
    tree.expand(node);
  }

  private setBranchSelection(node: CategoryNode, checked: boolean): void {
    for (const slug of this.branchSlugs(node)) {
      if (checked) {
        this.selectedSlugs.add(slug);
      } else {
        this.selectedSlugs.delete(slug);
      }
    }
  }

  private branchSlugs(node: CategoryNode): string[] {
    return [node.slug, ...(node.children?.flatMap((child) => this.branchSlugs(child)) ?? [])];
  }

  private collapseSiblings(tree: { collapse: (node: CategoryNode) => void }, siblings: CategoryNode[], activeNode: CategoryNode): void {
    siblings.filter((node) => node !== activeNode).forEach((node) => this.collapseBranch(tree, node));
  }

  private collapseBranch(tree: { collapse: (node: CategoryNode) => void }, node: CategoryNode): void {
    tree.collapse(node);
    node.children?.forEach((child) => this.collapseBranch(tree, child));
  }

  private findSiblings(siblings: CategoryNode[], activeNode: CategoryNode): CategoryNode[] | undefined {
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

  private emitSelection(): void {
    this.selectionChange.emit([...this.selectedSlugs]);
  }
}
