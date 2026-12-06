import { accountNumber, formatAccountNumber, parseCmsRows, splitParagraphLines } from './cms-rows';

describe('cms-rows', () => {
  it('splits Shift+Enter lines into paragraphs and drops empty ones', () => {
    expect(splitParagraphLines('<p>A<br>B</p><p>&nbsp;</p>')).toBe('<p>A</p><p>B</p>');
  });

  it('parses label / value rows and keeps other blocks as HTML', () => {
    const blocks = parseCmsRows(
      '<h3>Dane</h3><p><strong>Odbiorca:</strong> Fundacja Królicza Nora<br><strong>Numer konta:</strong> 09 2530 0008 2022 1093 5744 0001</p><p><i>Dziękujemy</i></p>',
    );

    expect(blocks).toEqual([
      { kind: 'html', html: '<h3>Dane</h3>' },
      { kind: 'row', label: 'Odbiorca', html: 'Fundacja Królicza Nora', account: null },
      { kind: 'row', label: 'Numer konta', html: '09 2530 0008 2022 1093 5744 0001', account: '09253000082022109357440001' },
      { kind: 'html', html: '<p><i>Dziękujemy</i></p>' },
    ]);
  });

  it('recognises account numbers written with or without spaces and the PL prefix', () => {
    expect(accountNumber('09253000082022109357440001')).toBe('09253000082022109357440001');
    expect(accountNumber('PL09 2530 0008 2022 1093 5744 0001')).toBe('09253000082022109357440001');
    expect(accountNumber('0001279381')).toBeNull();
  });

  it('formats an account number in groups of four', () => {
    expect(formatAccountNumber('09253000082022109357440001')).toBe('09 2530 0008 2022 1093 5744 0001');
  });
});
