import { firstParagraphText } from './site-contacts.store';

describe('firstParagraphText', () => {
  it('returns the plain text of the first non-empty paragraph', () => {
    expect(
      firstParagraphText('<p>&nbsp;</p><p><strong>Przyjedziemy</strong> i odłowimy<br>królika &amp; pomożemy.</p><p>Drugi akapit.</p>'),
    ).toBe('Przyjedziemy i odłowimy królika & pomożemy.');
  });

  it('uses text saved without paragraphs as a whole', () => {
    expect(firstParagraphText('Adopcje, blog i aktualności.')).toBe('Adopcje, blog i aktualności.');
  });

  it('returns an empty string for empty content', () => {
    expect(firstParagraphText('<p>&nbsp;</p>')).toBe('');
    expect(firstParagraphText(null)).toBe('');
  });
});
