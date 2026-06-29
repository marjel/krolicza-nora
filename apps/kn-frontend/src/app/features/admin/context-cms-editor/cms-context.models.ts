import { AdminAdoptionListing, AdminOrganization, AdminPage, AdminSnapshot } from '../admin/admin-api.service';

export type CmsEntityKind = 'page' | 'adoption' | 'organization';
export type CmsEditorMode = 'add' | 'edit';

export interface CmsEditorDialogData {
  mode: CmsEditorMode;
  path: string;
  kind?: CmsEntityKind;
}

export interface ResolvedCmsEntity {
  kind: CmsEntityKind;
  value: AdminPage | AdminAdoptionListing | AdminOrganization | null;
}

export function cleanCmsPath(path: string): string {
  return path.split('?')[0].split('#')[0] || '/';
}

export function defaultKindForPath(path: string): CmsEntityKind {
  const cleanPath = cleanCmsPath(path);
  if (cleanPath === '/adopcje/mapa') return 'organization';
  return cleanPath === '/adopcje/kroliczki' || cleanPath.startsWith('/adopcje/kroliczki/') ? 'adoption' : 'page';
}

export function resolveCmsEntity(snapshot: AdminSnapshot, path: string): ResolvedCmsEntity {
  const cleanPath = cleanCmsPath(path);

  if (cleanPath.startsWith('/adopcje/kroliczki/')) {
    const slug = cleanPath.split('/').at(-1);
    return { kind: 'adoption', value: snapshot.adoptionListings.find((listing) => listing.slug === slug) ?? null };
  }

  const slug = cleanPath === '/' ? 'home' : cleanPath === '/blog' ? 'blog' : cleanPath.split('/').at(-1);
  return { kind: 'page', value: snapshot.pages.find((page) => page.slug === slug) ?? null };
}
