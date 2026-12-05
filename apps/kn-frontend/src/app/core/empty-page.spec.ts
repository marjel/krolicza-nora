import { CmsPageContent } from './cms-content';
import { DEFAULT_PAGES, BAZAAR_GROUP_URL, GENERAL_FUNDRAISER_URL } from './default-pages';
import { isEmptyCmsPage } from './empty-page';

const emptyPage = (overrides: Partial<CmsPageContent> = {}): CmsPageContent => ({
  slug: 'interwencje',
  template: 'site',
  eyebrow: '',
  title: 'interwencje',
  body: '',
  main: { body: '', buttons: [], image: null },
  rightBlock: null,
  sections: [],
  ...overrides,
});

describe('isEmptyCmsPage', () => {
  it('treats the placeholder the API returns for a missing slug as empty', () => {
    expect(isEmptyCmsPage(emptyPage())).toBe(true);
    expect(isEmptyCmsPage(emptyPage({ main: { body: '<p>&nbsp;</p>' } }))).toBe(true);
  });

  it('does not flag pages with any content', () => {
    expect(isEmptyCmsPage(emptyPage({ main: { body: '<p>Treść</p>' } }))).toBe(false);
    expect(isEmptyCmsPage(emptyPage({ sections: [{ title: 'Zbiórka', body: '' }] }))).toBe(false);
    expect(isEmptyCmsPage(emptyPage({ rightBlock: { title: 'Dane', body: '' } }))).toBe(false);
  });

  it('ignores templates that load their own data and the initial loading state', () => {
    expect(isEmptyCmsPage(emptyPage({ template: 'blog' }))).toBe(false);
    expect(isEmptyCmsPage(emptyPage({ template: 'social' }))).toBe(false);
    expect(isEmptyCmsPage(emptyPage({ slug: '' }))).toBe(false);
  });
});

describe('DEFAULT_PAGES', () => {
  it('links the bazaar and the general fundraiser while their CMS pages are empty', () => {
    expect(isEmptyCmsPage(DEFAULT_PAGES['bazarek'])).toBe(false);
    expect(DEFAULT_PAGES['bazarek'].main?.buttons?.[0]?.url).toBe(BAZAAR_GROUP_URL);
    expect(DEFAULT_PAGES['zbiorki'].template).toBe('fundraisers');
    expect(DEFAULT_PAGES['zbiorki'].sections[0]?.linkUrl).toBe(GENERAL_FUNDRAISER_URL);
  });
});
