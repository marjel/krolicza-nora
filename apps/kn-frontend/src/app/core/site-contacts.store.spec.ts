import { firstParagraphText } from './site-contacts.store';

describe('firstParagraphText', () => {
  it('returns the plain text of the first non-empty paragraph', () => {
    expect(
      firstParagraphText('<p>&nbsp;</p><p><strong>Przyjedziemy</strong> i odłowimy<br>królika &amp; pomożemy.</p><p>Drugi akapit.</p>'),
    ).toBe('Przyjedziemy i odłowimy królika & pomożemy.');
  });

  it('returns an empty string without paragraphs', () => {
    expect(firstParagraphText('<h3>Nagłówek</h3>')).toBe('');
    expect(firstParagraphText(null)).toBe('');
  });
});
