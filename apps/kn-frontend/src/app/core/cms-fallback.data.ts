import { HomeContent, NavigationContent } from './cms-content';

export const fallbackNavigation: NavigationContent = {
  main: [
    {
      label: 'Kr\u00f3licza Nora',
      path: '/',
      icon: 'home',
      children: [
        { label: 'Misja', path: '/misja', icon: 'eco' },
        {
          label: 'Fundacja',
          path: '/fundacja',
          icon: 'volunteer_activism',
          children: [
            { label: 'Cel', path: '/fundacja/cel', icon: 'flag' },
            { label: 'Statut', path: '/fundacja/statut', icon: 'gavel' },
            { label: 'Dane', path: '/fundacja/dane', icon: 'info' },
          ],
        },
        { label: 'Media spo\u0142eczno\u015bciowe', path: '/media-spolecznosciowe', icon: 'share' },
        { label: 'Kontakt', path: '/kontakt', icon: 'mail' },
      ],
    },
    { label: 'Blog', path: '/blog', icon: 'article' },
    {
      label: 'Adopcje/Pomoc',
      path: '/adopcje',
      icon: 'favorite',
      children: [
        { label: 'Kr\u00f3liczki do adopcji', path: '/adopcje/kroliczki', icon: 'pets' },
        { label: 'Wyszukiwarka na mapie', path: '/adopcje/mapa', icon: 'map' },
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
    { title: 'Fundacja', body: 'Podstawowe informacje o Fundacji Kr\u00f3liczej Nory im. Maczka.', icon: 'volunteer_activism' },
    { title: 'Media spo\u0142eczno\u015bciowe', body: 'Agregacja aktywno\u015bci i kana\u0142\u00f3w, kt\u00f3re p\u00f3\u017aniej podepniemy przez CMS.', icon: 'share' },
    { title: 'Adopcje', body: 'Profile kr\u00f3liczk\u00f3w szukaj\u0105cych odpowiedzialnych opiekun\u00f3w.', icon: 'pets' },
  ],
};
