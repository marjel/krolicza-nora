import { AdminSnapshot } from '../admin/admin-api.service';
import { routes } from '../../../app.routes';
import { cmsPageSlugForPath, organizationCmsPath, resolveCmsEntity } from './cms-context.models';

describe('CMS context models', () => {
  it('resolves an organization from its map editor path', () => {
    const organization = { slug: 'uszate-serca', name: 'Uszate Serca' };
    const snapshot = {
      organizations: [organization],
      adoptionListings: [],
      pages: [],
      menuItems: [],
    } as unknown as AdminSnapshot;

    expect(resolveCmsEntity(snapshot, organizationCmsPath(organization.slug))).toEqual({
      kind: 'organization',
      value: organization,
    });
  });
});

describe('cmsPageSlugForPath', () => {
  // A page shows the CMS page named in its route; the editor must open the same one,
  // otherwise edits are saved to a page the site never shows.
  it('opens the same CMS page that each route shows', () => {
    const mismatches = routes
      .filter((route) => typeof route.data?.['cmsSlug'] === 'string' && route.path)
      .map((route) => ({ path: `/${route.path}`, shown: route.data!['cmsSlug'], edited: cmsPageSlugForPath(`/${route.path}`) }))
      .filter(({ shown, edited }) => shown !== edited);

    expect(mismatches).toEqual([]);
  });
});

describe('resolveCmsEntity for mapped addresses', () => {
  it('never opens a look-alike page for "Konto fundacji"', () => {
    const snapshot = {
      organizations: [],
      adoptionListings: [],
      pages: [{ slug: 'konto' }],
      menuItems: [{ path: '/jak-pomoc/konto', label: 'Konto' }],
    } as unknown as AdminSnapshot;

    expect(resolveCmsEntity(snapshot, '/jak-pomoc/konto')).toEqual({ kind: 'page', value: null });
    expect(cmsPageSlugForPath('/jak-pomoc/konto')).toBe('konto-fundacji');
  });
});
