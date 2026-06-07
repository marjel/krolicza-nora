import { CategoryNode, NavLink, ProductSummary } from './cms.types';

export const shopCategories: CategoryNode[] = [
  { label: 'Siano', slug: 'siano', description: 'Siana bazowe i specjalistyczne.' },
  { label: 'Gałązki', slug: 'galazki', description: 'Bezpieczne gałązki i naturalne gryzaki.' },
  {
    label: 'Króliki',
    slug: 'kroliki',
    description: 'Pełny katalog produktów dla królików.',
    children: [
      { label: 'Siano', slug: 'kroliki-siano' },
      { label: 'Gałązki', slug: 'kroliki-galazki' },
      { label: 'Zioła', slug: 'ziola', children: [
        { label: 'Mieszanki', slug: 'mieszanki' },
        { label: 'Zioła jednorodne', slug: 'ziola-jednorodne' },
        { label: 'Kwiaty', slug: 'kwiaty' },
      ] },
      { label: 'Granulaty', slug: 'granulaty' },
      { label: 'Suplementy', slug: 'suplementy', children: [
        { label: 'Probiotyki', slug: 'probiotyki' },
        { label: 'Witaminy', slug: 'witaminy' },
        { label: 'Karma ratunkowa', slug: 'karma-ratunkowa' },
        { label: 'Płyn na odkłaczanie', slug: 'plyn-na-odklaczanie' },
      ] },
      { label: 'Przysmaki', slug: 'przysmaki', children: [
        { label: 'Korzenie', slug: 'korzenie' },
        { label: 'Owoce', slug: 'owoce' },
        { label: 'Nasiona', slug: 'nasiona' },
      ] },
      { label: 'Higiena', slug: 'higiena', children: [
        { label: 'Pellet', slug: 'pellet' },
        { label: 'Celuloza', slug: 'celuloza' },
        { label: 'Bawełna', slug: 'bawelna' },
        { label: 'Podkłady', slug: 'podklady' },
        { label: 'Maty', slug: 'maty' },
        { label: 'Środki do czyszczenia', slug: 'srodki-do-czyszczenia' },
        { label: 'Środki do dezynfekcji', slug: 'srodki-do-dezynfekcji' },
        { label: 'Parownice', slug: 'parownice' },
      ] },
      { label: 'Paśniki i kuwetopaśniki', slug: 'pasniki-i-kuwetopasniki' },
      { label: 'Akcesoria', slug: 'akcesoria', children: [
        { label: 'Kuwety', slug: 'kuwety' },
        { label: 'Miski', slug: 'miski' },
        { label: 'Zabawki', slug: 'zabawki' },
        { label: 'Strzykawki', slug: 'strzykawki' },
        { label: 'Miarki', slug: 'miarki' },
      ] },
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
    description: 'Produkty dla ludzi, które wspierają misję sklepu i fundacji.',
    children: [
      { label: 'Lampki', slug: 'lampki' },
      { label: 'Naczynia', slug: 'naczynia' },
      { label: 'Poduszki', slug: 'poduszki' },
      { label: 'Figurki', slug: 'figurki' },
      { label: 'Książka', slug: 'ksiazka' },
    ],
  },
];

export const products: ProductSummary[] = [
  {
    id: 'hay-1',
    name: 'Siano łąkowe',
    description: 'Aromatyczne siano łąkowe jako baza codziennej diety królików.',
    priceCents: 2499,
    categorySlug: 'siano',
    image: { src: 'assets/products/realistic/meadow-hay.png', alt: 'Naturalne siano łąkowe dla królików' },
    gallery: [
      { src: 'assets/products/realistic/meadow-hay.png', alt: 'Naturalne siano łąkowe dla królików' },
      { src: 'assets/products/hay-detail.png', alt: 'Zbliżenie na siano łąkowe' },
    ],
  },
  {
    id: 'branches-1',
    name: 'Gałązki jabłoni',
    description: 'Naturalne gałązki jabłoni do ścierania zębów i wzbogacenia środowiska.',
    priceCents: 1850,
    categorySlug: 'galazki',
    image: { src: 'assets/products/realistic/apple-branches.png', alt: 'Pęczek gałązek jabłoni dla królików' },
    gallery: [
      { src: 'assets/products/realistic/apple-branches.png', alt: 'Pęczek gałązek jabłoni dla królików' },
      { src: 'assets/products/branches-detail.png', alt: 'Zbliżenie na gałązki jabłoni' },
    ],
  },
  {
    id: 'herbs-1',
    name: 'Mieszanka ziół',
    description: 'Suszone liście i kwiaty jako urozmaicenie diety.',
    priceCents: 3100,
    categorySlug: 'ziola',
    image: { src: 'assets/products/realistic/rabbit-herbs.png', alt: 'Mieszanka suszonych ziół dla królików' },
    gallery: [
      { src: 'assets/products/realistic/rabbit-herbs.png', alt: 'Mieszanka suszonych ziół dla królików' },
      { src: 'assets/products/herbs-detail.png', alt: 'Zbliżenie na mieszankę ziół' },
    ],
  },
  {
    id: 'pellets-1',
    name: 'Granulat wysokowłóknisty',
    description: 'Uzupełniający granulat z wysoką zawartością włókna.',
    priceCents: 3990,
    categorySlug: 'granulaty',
    image: { src: 'assets/products/realistic/rabbit-pellets.png', alt: 'Granulat wysokowłóknisty dla królików' },
    gallery: [
      { src: 'assets/products/realistic/rabbit-pellets.png', alt: 'Granulat wysokowłóknisty dla królików' },
    ],
  },
  {
    id: 'probiotic-1',
    name: 'Probiotyk dla królików',
    description: 'Preparat wspierający florę jelitową w okresach zwiększonego ryzyka.',
    priceCents: 4590,
    categorySlug: 'probiotyki',
    image: { src: 'assets/products/realistic/rabbit-probiotic.png', alt: 'Probiotyk dla królików w butelce z aplikatorem' },
    gallery: [
      { src: 'assets/products/realistic/rabbit-probiotic.png', alt: 'Probiotyk dla królików w butelce z aplikatorem' },
    ],
  },
  {
    id: 'pellet-litter-1',
    name: 'Pellet higieniczny',
    description: 'Naturalny pellet drzewny do kuwet i higieny codziennej.',
    priceCents: 2990,
    categorySlug: 'pellet',
    image: { src: 'assets/products/realistic/wood-pellet-litter.png', alt: 'Naturalny pellet higieniczny do kuwety' },
    gallery: [
      { src: 'assets/products/realistic/wood-pellet-litter.png', alt: 'Naturalny pellet higieniczny do kuwety' },
    ],
  },
];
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
    {
      label: 'Sklep w Króliczej Norze',
      path: '/sklep',
      icon: 'storefront',
      featured: true,
      children: shopCategories.map((category) => ({
        label: category.label,
        path: `/sklep/kategoria/${category.slug}`,
        icon: category.status === 'future' ? 'schedule' : 'chevron_right',
        children: category.children?.map((child) => ({
          label: child.label,
          path: `/sklep/kategoria/${child.slug}`,
          icon: 'subdirectory_arrow_right',
          children: child.children?.map((subChild) => ({
            label: subChild.label,
            path: `/sklep/kategoria/${subChild.slug}`,
            icon: 'keyboard_arrow_right',
          })),
        })),
      })),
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

