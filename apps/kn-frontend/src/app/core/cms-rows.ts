/**
 * Helpers for CMS panels written as "**Label:** value" lines (registry data, bank transfer
 * details). Editors type these lines with Enter or Shift+Enter, so both forms are handled.
 */

/** A "**Label:** value" line, or any other block of the panel kept as HTML. */
export type CmsRowBlock =
  | { kind: 'row'; label: string; html: string; account: string | null }
  | { kind: 'html'; html: string };

/**
 * Lines typed with Shift+Enter arrive as one paragraph with <br> breaks. Each line becomes
 * its own paragraph, and empty spacer lines are dropped.
 */
export function splitParagraphLines(html: string | null | undefined): string {
  return (html ?? '')
    .replace(/<p([^>]*)>([\s\S]*?)<\/p>/gi, (_match, attributes: string, inner: string) =>
      inner
        .split(/<br\s*\/?>/i)
        .map((line) => `<p${attributes}>${line}</p>`)
        .join(''),
    )
    .replace(/<p[^>]*>(?:\s|&nbsp;|&#160;| )*<\/p>/gi, '');
}

/** Splits a panel into label / value rows; other blocks (headings, notes, lists) stay as HTML. */
export function parseCmsRows(html: string | null | undefined): CmsRowBlock[] {
  const blocks = splitParagraphLines(html).match(/<(p|h[1-6]|ul|ol|blockquote)\b[^>]*>[\s\S]*?<\/\1>/gi) ?? [];

  return blocks.map((block): CmsRowBlock => {
    const row = /^<p[^>]*>\s*<(strong|b)>([\s\S]*?)<\/\1>\s*:?\s*([\s\S]*?)\s*<\/p>$/i.exec(block);
    if (!row) return { kind: 'html', html: block };

    const label = stripTags(row[2]).replace(/:\s*$/, '').trim();
    const value = row[3].trim();
    return { kind: 'row', label, html: value, account: accountNumber(stripTags(value)) };
  });
}

/** The 26 digits of a Polish account number (optionally written as an IBAN with "PL"), or null. */
export function accountNumber(text: string): string | null {
  const compact = text.replace(/[\s -]/g, '');
  const match = /^(?:PL)?(\d{26})$/i.exec(compact);
  return match ? match[1] : null;
}

/** "09 2530 0008 2022 1093 5744 0001": the two check digits, then groups of four. */
export function formatAccountNumber(digits: string): string {
  return [digits.slice(0, 2), ...(digits.slice(2).match(/.{1,4}/g) ?? [])].join(' ');
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim();
}
