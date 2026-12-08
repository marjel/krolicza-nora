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

const PAGE_SLUG_BY_PATH: Record<string, string> = {
  '/': 'home',
  '/misja': 'misja',
  '/fundacja': 'fundacja',
  '/fundacja/cel': 'cel',
  '/fundacja/statut': 'statut',
  '/fundacja/dane': 'dane',
  '/media-spolecznosciowe': 'media-spolecznosciowe',
  '/pilna-pomoc': 'pilna-pomoc',
  '/kontakt': 'kontakt',
  // Not "konto": saving that page renames the account item of the menu (/konto).
  '/jak-pomoc/konto': 'konto-fundacji',
  '/blog': 'blog',
  '/adopcje': 'adopcje',
  '/adopcje/kroliczki': 'kroliczki-do-adopcji',
  '/adopcje/mapa': 'mapa-adopcji',
  '/adopcje/kreator-opiekuna': 'kreator-opiekuna',
};

/** The CMS page slug the editor opens for a site address. */
export function cmsPageSlugForPath(path: string): string | undefined {
  const cleanPath = cleanCmsPath(path);
  return PAGE_SLUG_BY_PATH[cleanPath] ?? cleanPath.split('/').filter(Boolean).at(-1);
}

export function cleanCmsPath(path: string): string {
  return path.split('?')[0].split('#')[0] || '/';
}

export function defaultKindForPath(path: string): CmsEntityKind {
  const cleanPath = cleanCmsPath(path);
  if (cleanPath === '/adopcje/mapa') return 'organization';
  return cleanPath === '/adopcje/kroliczki' || cleanPath.startsWith('/adopcje/kroliczki/') ? 'adoption' : 'page';
}

export function organizationCmsPath(slug: string): string {
  return `/adopcje/mapa/organizacje/${slug}`;
}

export function resolveCmsEntity(snapshot: AdminSnapshot, path: string): ResolvedCmsEntity {
  const cleanPath = cleanCmsPath(path);

  if (cleanPath.startsWith('/adopcje/mapa/organizacje/')) {
    const slug = cleanPath.split('/').at(-1);
    return { kind: 'organization', value: snapshot.organizations.find((organization) => organization.slug === slug) ?? null };
  }

  if (cleanPath.startsWith('/adopcje/kroliczki/')) {
    const slug = cleanPath.split('/').at(-1);
    return { kind: 'adoption', value: snapshot.adoptionListings.find((listing) => listing.slug === slug) ?? null };
  }

  const slug = cmsPageSlugForPath(cleanPath);
  // A mapped address has exactly one page; never fall back to a look-alike such as "konto".
  if (PAGE_SLUG_BY_PATH[cleanPath]) {
    return { kind: 'page', value: snapshot.pages.find((candidate) => candidate.slug === slug) ?? null };
  }
  const fullSlug = cleanPath === '/' ? 'home' : cleanPath.split('/').filter(Boolean).join('-');
  const menuItem = snapshot.menuItems.find((item) => cleanCmsPath(item.path) === cleanPath);
  const menuSlug = menuItem?.path.split('/').filter(Boolean).at(-1);
  // Exact slug first, so a page with a similar address (e.g. "konto") is never picked instead.
  const page = [slug, fullSlug, menuSlug]
    .map((candidateSlug) => snapshot.pages.find((candidate) => candidate.slug === candidateSlug))
    .find(Boolean);
  return { kind: 'page', value: page ?? null };
}
