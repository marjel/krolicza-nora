import { AdminSnapshot } from '../admin/admin-api.service';
import { organizationCmsPath, resolveCmsEntity } from './cms-context.models';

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
