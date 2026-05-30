export interface CategoryNode {
  label: string;
  slug: string;
  status?: 'active' | 'future';
  children?: CategoryNode[];
}

export const shopCategories: CategoryNode[] = [
  { label: 'Siano', slug: 'siano' },
  { label: 'Gałązki', slug: 'galazki' },
  {
    label: 'Króliki',
    slug: 'kroliki',
    children: [
      { label: 'Siano', slug: 'siano' },
      { label: 'Gałązki', slug: 'galazki' },
      { label: 'Zioła', slug: 'ziola' },
      { label: 'Granulaty', slug: 'granulaty' },
      { label: 'Suplementy', slug: 'suplementy' },
      { label: 'Przysmaki', slug: 'przysmaki' },
      { label: 'Higiena', slug: 'higiena' },
      { label: 'Paśniki i kuwetopaśniki', slug: 'pasniki-i-kuwetopasniki' },
      { label: 'Akcesoria', slug: 'akcesoria' },
      { label: 'Domki', slug: 'domki' },
      { label: 'Tunele', slug: 'tunele' },
      { label: 'Łóżeczka i dywaniki', slug: 'lozeczka-i-dywaniki' },
    ],
  },
  { label: 'Szynszyle', slug: 'szynszyle', status: 'future' },
  { label: 'Kawie domowe', slug: 'kawie-domowe', status: 'future' },
  { label: 'Papugi', slug: 'papugi', status: 'future' },
  {
    label: 'Małpy',
    slug: 'malpy',
    children: [
      { label: 'Lampki', slug: 'lampki' },
      { label: 'Naczynia', slug: 'naczynia' },
      { label: 'Poduszki', slug: 'poduszki' },
      { label: 'Figurki', slug: 'figurki' },
      { label: 'Książka', slug: 'ksiazka' },
    ],
  },
];

export const checkoutSteps = ['Koszyk', 'Dane', 'Dostawa', 'Płatność', 'Podsumowanie'];
