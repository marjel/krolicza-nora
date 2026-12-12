import { filterArticlesByTags } from './blog.page';

describe('filterArticlesByTags', () => {
  const articles = [
    { slug: 'a', tags: [{ slug: 'hodowla' }] },
    { slug: 'b', tags: [{ slug: 'etyka' }, { slug: 'kroliki' }] },
    { slug: 'c', tags: [] },
  ];

  it('shows every article when no tag is picked', () => {
    expect(filterArticlesByTags(articles, []).map((article) => article.slug)).toEqual(['a', 'b', 'c']);
  });

  it('shows only articles with a picked tag', () => {
    expect(filterArticlesByTags(articles, ['kroliki']).map((article) => article.slug)).toEqual(['b']);
    expect(filterArticlesByTags(articles, ['kroliki', 'hodowla']).map((article) => article.slug)).toEqual(['a', 'b']);
  });
});
