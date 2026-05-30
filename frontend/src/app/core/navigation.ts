export interface NavLink {
  label: string;
  path: string;
  featured?: boolean;
}

export const mainNavLinks: NavLink[] = [
  { label: 'Królicza Nora', path: '/' },
  { label: 'W Króliczej Norze', path: '/sklep', featured: true },
  { label: 'Blog', path: '/blog' },
  { label: 'Fundacja', path: '/fundacja' },
  { label: 'Kontakt', path: '/kontakt' },
];

export const utilityLinks: NavLink[] = [
  { label: 'Konto', path: '/konto' },
  { label: 'Dostępność', path: '/dostepnosc' },
];
