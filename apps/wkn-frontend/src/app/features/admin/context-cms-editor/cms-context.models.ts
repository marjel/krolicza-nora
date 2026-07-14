import { AdminCategory, AdminPage, AdminProduct, AdminSnapshot } from '../admin/admin-api.service';

export type CmsEntityKind = 'page' | 'category' | 'product';
export type CmsEditorMode = 'add' | 'edit';

export interface CmsEditorDialogData {
  mode: CmsEditorMode;
  path: string;
  kind?: CmsEntityKind;
}

export interface ResolvedCmsEntity {
  kind: CmsEntityKind;
  value: AdminPage | AdminCategory | AdminProduct | null;
}

export function cleanCmsPath(path: string): string {
  return path.split('?')[0].split('#')[0] || '/';
}

export function defaultKindForPath(path: string): CmsEntityKind {
  const cleanPath = cleanCmsPath(path);
  if (cleanPath.startsWith('/kategoria/')) return 'product';
  if (cleanPath.startsWith('/produkt/')) return 'product';
  if (cleanPath === '/') return 'product';
  return 'page';
}

export function resolveCmsEntity(snapshot: AdminSnapshot, path: string): ResolvedCmsEntity {
  const cleanPath = cleanCmsPath(path);

  if (cleanPath.startsWith('/produkt/')) {
    const slug = cleanPath.split('/').at(-1);
    return { kind: 'product', value: snapshot.products.find((product) => product.slug === slug || product.sku === slug) ?? null };
  }

  if (cleanPath.startsWith('/kategoria/')) {
    const slug = cleanPath.split('/').at(-1);
    return { kind: 'category', value: snapshot.categories.find((category) => category.slug === slug) ?? null };
  }

  const slug = cleanPath === '/' ? 'shop' : cleanPath === '/blog' ? 'blog' : cleanPath.split('/').at(-1);
  return { kind: 'page', value: snapshot.pages.find((page) => page.slug === slug) ?? null };
}

