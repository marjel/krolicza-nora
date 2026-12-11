import { CmsPageContent } from './cms-content';

/** The foundation's charity bazaar group on Facebook. */
export const BAZAAR_GROUP_URL = 'https://www.facebook.com/groups/697053439989560/';

/** All of the foundation's fundraisers on pomagam.pl. */
export const GENERAL_FUNDRAISER_URL = 'https://pomagam.pl/org/fundacjakroliczanora';

const page = (slug: string, title: string, body: string, extra: Partial<CmsPageContent> = {}): CmsPageContent => ({
  slug,
  template: 'site',
  eyebrow: 'Jak pomóc',
  title,
  body,
  tags: [],
  main: { body, buttons: [], image: null, imageAlign: 'top_left', imageSizeMode: 'width', buttonsAlign: 'left' },
  rightBlock: null,
  sections: [],
  ...extra,
});

/**
 * Content shown for these slugs while their CMS page is still empty, so the key links work from
 * day one. Once the editors add content in the CMS, the CMS page is shown instead.
 */
export const DEFAULT_PAGES: Record<string, CmsPageContent> = {
  bazarek: (() => {
    const body =
      '<p>Na naszej grupie bazarkowej na Facebooku sprzedajemy i licytujemy rzeczy przekazane przez darczyńców. ' +
      'Cały dochód przeznaczamy na króliki pod opieką fundacji.</p>' +
      '<ul><li>Kupuj i licytuj.</li><li>Przekaż rzeczy na bazarek.</li><li>Udostępniaj aukcje znajomym.</li></ul>';
    const base = page('bazarek', 'Bazarek na Facebooku', body);
    return {
      ...base,
      main: { ...base.main!, buttons: [{ label: 'Przejdź do grupy na Facebooku', url: BAZAAR_GROUP_URL }] },
    };
  })(),
  zbiorki: page('zbiorki', 'Zbiórki', '<p>Zbiórki prowadzimy na pomagam.pl.</p>', {
    template: 'fundraisers',
    sections: [
      {
        key: 'ogolna',
        title: 'Zbiórka na Fundację Królicza Nora',
        body: '<p>Wspiera wszystko, co robimy: leczenie, kastracje, interwencje, karmę i siano dla królików w domach tymczasowych.</p>',
        linkUrl: GENERAL_FUNDRAISER_URL,
        linkLabel: 'Wesprzyj na pomagam.pl',
      },
    ],
  }),
};
