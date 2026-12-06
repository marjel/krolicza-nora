import { HomeContent, NavigationContent } from './cms-content';

export const fallbackNavigation: NavigationContent = {
  main: [
    {
      label: 'O fundacji',
      path: '/fundacja',
      icon: 'volunteer_activism',
      children: [
        { label: 'Historia Kr\u00f3liczej Nory', path: '/fundacja/historia', icon: 'history_edu' },
        { label: 'Cel', path: '/fundacja/cel', icon: 'flag' },
        { label: 'Statut', path: '/fundacja/statut', icon: 'gavel' },
        { label: 'Dane i kontakt', path: '/kontakt', icon: 'mail' },
        { label: 'Media spo\u0142eczno\u015bciowe', path: '/media-spolecznosciowe', icon: 'share' },
      ],
    },
    {
      label: 'Dzia\u0142ania fundacji',
      path: '/dzialania',
      icon: 'campaign',
      children: [
        { label: 'Petycje', path: '/dzialania/petycje', icon: 'campaign' },
        { label: 'Interwencje', path: '/dzialania/interwencje', icon: 'health_and_safety' },
      ],
    },
    {
      label: 'Wolontariat',
      path: '/wolontariat',
      icon: 'diversity_3',
      children: [
        { label: 'Jak zosta\u0107 wolontariuszem', path: '/wolontariat/jak-zostac-wolontariuszem', icon: 'how_to_reg' },
      ],
    },
    { label: 'Blog', path: '/blog', icon: 'article' },
    {
      label: 'Jak pom\u00f3c',
      path: '/jak-pomoc',
      icon: 'handshake',
      children: [
        { label: 'Bazarek na Facebooku', path: '/jak-pomoc/bazarek', icon: 'storefront' },
        { label: 'Zbi\u00f3rki', path: '/jak-pomoc/zbiorki', icon: 'savings' },
        { label: 'Konto fundacji', path: '/jak-pomoc/konto', icon: 'account_balance' },
      ],
    },
    {
      label: 'Adopcje',
      path: '/adopcje',
      icon: 'favorite',
      children: [
        { label: 'Kr\u00f3liczki do adopcji', path: '/adopcje/kroliczki', icon: 'pets' },
        { label: 'Rejestracja opiekuna', path: '/adopcje/kreator-opiekuna', icon: 'person_add' },
      ],
    },
  ],
  utility: [
    { label: 'Konto', path: '/konto', icon: 'account_circle' },
    { label: 'Dost\u0119pno\u015b\u0107', path: '/dostepnosc', icon: 'accessibility_new' },
  ],
};

export const fallbackHomeContent: HomeContent = {
  eyebrow: 'Kr\u00f3licza Nora',
  title: 'Strona g\u0142\u00f3wna serwisu.',
  body: 'Tu opowiemy o misji, adopcjach, dzia\u0142aniach fundacji i codziennej pracy. Serwis ma prowadzi\u0107 do \u015bwiadomej opieki nad zwierz\u0119tami.',
  sections: [
    { title: 'Misja', body: 'Warto\u015bci, zasady i tre\u015bci edukacyjne zgodne z dobrostanem zwierz\u0105t.', icon: 'eco' },
    { title: 'Fundacja', body: 'Podstawowe informacje o Fundacji Kr\u00f3licza Nora.', icon: 'volunteer_activism' },
    { title: 'Media spo\u0142eczno\u015bciowe', body: 'Agregacja aktywno\u015bci i kana\u0142\u00f3w, kt\u00f3re p\u00f3\u017aniej podepniemy przez CMS.', icon: 'share' },
    { title: 'Adopcje', body: 'Profile kr\u00f3liczk\u00f3w szukaj\u0105cych odpowiedzialnych opiekun\u00f3w.', icon: 'pets' },
  ],
};
