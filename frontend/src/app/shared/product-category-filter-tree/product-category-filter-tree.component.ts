import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTreeModule } from '@angular/material/tree';

import { CategoryNode } from '../../core/cms-content';

@Component({
  selector: 'app-product-category-filter-tree',
  imports: [MatCheckboxModule, MatTreeModule],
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

  private emitSelection(): void {
    this.selectionChange.emit([...this.selectedSlugs]);
  }
}
