import { CmsPageContent } from './cms-content';

/** Templates whose whole content comes from the CMS page itself (others load their own data). */
const CMS_ONLY_TEMPLATES = new Set(['site', 'page', 'fundraisers']);

function hasText(html: string | null | undefined): boolean {
  if (!html) return false;
  if (/<(img|iframe|video|audio|table)\b/i.test(html)) return true;
  const text = html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').trim();
  return text.length > 0;
}

/**
 * True when the CMS has nothing to show for this page yet. The API answers a missing slug with
 * an empty page (title equal to the slug), so pages that were added to the menu before the
 * editors filled them in look like this.
 */
export function isEmptyCmsPage(page: CmsPageContent): boolean {
  if (!page.slug || !CMS_ONLY_TEMPLATES.has(page.template)) return false;
  return (
    !hasText(page.main?.body) &&
    !hasText(page.body) &&
    !page.main?.image &&
    !(page.main?.buttons?.length) &&
    !page.rightBlock &&
    !(page.sections?.length) &&
    !(page.slideshow?.length)
  );
}
