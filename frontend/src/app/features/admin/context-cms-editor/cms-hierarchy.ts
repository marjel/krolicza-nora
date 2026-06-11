export interface CmsHierarchyItem {
  id: number;
  parentId?: number | null;
  position?: number;
}

export interface CmsHierarchyOption<T> {
  item: T;
  depth: number;
}

export function buildCmsHierarchy<T extends CmsHierarchyItem>(items: readonly T[]): CmsHierarchyOption<T>[] {
  const knownIds = new Set(items.map((item) => item.id));
  const children = new Map<number | null, T[]>();

  for (const item of items) {
    const parentId = item.parentId && knownIds.has(item.parentId) ? item.parentId : null;
    children.set(parentId, [...(children.get(parentId) ?? []), item]);
  }

  for (const siblings of children.values()) {
    siblings.sort((left, right) => (left.position ?? 0) - (right.position ?? 0));
  }

  const result: CmsHierarchyOption<T>[] = [];
  const visit = (parentId: number | null, depth: number) => {
    for (const item of children.get(parentId) ?? []) {
      result.push({ item, depth });
      visit(item.id, depth + 1);
    }
  };

  visit(null, 0);
  return result;
}
