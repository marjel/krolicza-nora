import { CmsPageContent } from './cms-content';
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
