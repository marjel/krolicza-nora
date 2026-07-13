import { NavLink } from './cms.types';

export const navigation: { main: NavLink[]; utility: NavLink[] } = {
  main: [
    {
      label: 'Królicza Nora',
      path: '/',
      icon: 'home',
      children: [
        { label: 'Misja', path: '/misja', icon: 'eco' },
        {
          label: 'Fundacja',
          path: '/fundacja',
          icon: 'volunteer_activism',
          children: [
            { label: 'Fundacja Króliczej Nory im. Maczka', path: '/fundacja/o-fundacji', icon: 'volunteer_activism' },
            { label: 'Statut', path: '/fundacja/statut', icon: 'gavel' },
            { label: 'Króliczki do adopcji', path: '/fundacja/adopcje', icon: 'pets' },
          ],
        },
        { label: 'Zwierzaki na tymczasie', path: '/zwierzaki-na-tymczasie', icon: 'pets' },
        { label: 'Media społecznościowe', path: '/media-spolecznosciowe', icon: 'share' },
        { label: 'Wideo', path: '/wideo', icon: 'smart_display' },
        { label: 'Kontakt', path: '/kontakt', icon: 'mail' },
      ],
    },
    { label: 'Blog', path: '/blog', icon: 'article' },
    {
      label: 'Adopcje',
      path: '/adopcje',
      icon: 'favorite',
      children: [
        { label: 'Króliczki do adopcji', path: '/adopcje/kroliczki', icon: 'pets' },
        { label: 'Wyszukiwarka na mapie', path: '/adopcje/mapa', icon: 'map' },
        { label: 'Kreator opiekuna', path: '/adopcje/kreator-opiekuna', icon: 'favorite' },
      ],
    },
  ],
  utility: [
    { label: 'Konto', path: '/konto', icon: 'account_circle' },
    { label: 'Dostępność', path: '/dostepnosc', icon: 'accessibility_new' },
  ],
};
