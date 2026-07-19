import { CategoryContent, CategoryNode, CheckoutContent, HomeContent, NavigationContent, ProductDetail, ProductSummary, ShopContent } from './cms-content';

export const shopCategories: CategoryNode[] = [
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
  {
    label: 'Kawie domowe',
    slug: 'kawie-domowe',
    children: [
      { label: 'Siano', slug: 'kawie-siano' },
      { label: 'Zioła', slug: 'kawie-ziola' },
      { label: 'Gałązki', slug: 'kawie-galazki' },
      { label: 'Granulat', slug: 'kawie-granulat' },
      { label: 'Akcesoria', slug: 'kawie-akcesoria' },
      { label: 'Domki', slug: 'kawie-domki' },
      { label: 'Tunele', slug: 'kawie-tunele' },
    ],
  },
  {
    label: 'Papugi',
    slug: 'papugi',
    children: [
      { label: 'Klatki', slug: 'papugi-klatki' },
      { label: 'Pokarm', slug: 'papugi-pokarm' },
      { label: 'Zabawki', slug: 'papugi-zabawki' },
    ],
  },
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

const categoryToNavLinks = (categories: CategoryNode[]): NavigationContent['main'] =>
  categories.map((category) => ({
    label: category.label,
    path: `/kategoria/${category.slug}`,
    icon: category.status === 'future' ? 'schedule' : 'chevron_right',
    children: category.children ? categoryToNavLinks(category.children) : undefined,
  }));

export const fallbackNavigation: NavigationContent = {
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
      path: '/',
      icon: 'storefront',
      featured: true,
      children: categoryToNavLinks(shopCategories),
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

export const fallbackHomeContent: HomeContent = {
  eyebrow: 'Królicza Nora',
  title: 'Strona główna serwisu i wejście do sklepu.',
  body: 'Tu opowiemy o misji, tymczasach, adopcjach i codziennej pracy. Sklep w Króliczej Norze będzie najważniejszym miejscem zakupowym, ale cały serwis ma prowadzić do świadomej opieki nad zwierzętami.',
  sections: [
    { title: 'Misja', body: 'Wartości, zasady sprzedaży i treści edukacyjne zgodne z dobrostanem zwierząt.', icon: 'eco' },
    { title: 'Zwierzaki na tymczasie', body: 'Miejsce na profile zwierząt, opisy potrzeb i aktualny status.', icon: 'pets' },
    { title: 'Media społecznościowe', body: 'Agregacja aktywności i kanałów, które później podepniemy przez CMS.', icon: 'share' },
    { title: 'Wideo', body: 'Wybrane filmy z YouTube, zarządzane z panelu administratora.', icon: 'smart_display' },
  ],
};

export const fallbackShopContent: ShopContent = {
  eyebrow: 'Sklep w Króliczej Norze',
  title: 'Sklep ma być szybki, czytelny i mocno wyeksponowany.',
  body: 'Kategorie są przygotowane jako drzewo CMS. Te same działy, na przykład siano i gałązki, mogą być widoczne w kilku miejscach menu bez duplikowania danych produktowych.',
  callout: {
    key: 'callout',
    title: 'Kategorie zarządzane z backendu',
    body: 'Administrator zmieni kolejność, nazwy, statusy i widoczność bez wdrożenia frontendu.',
  },
  rightBlock: {
    key: 'callout',
    title: 'Kategorie zarządzane z backendu',
    body: 'Administrator zmieni kolejność, nazwy, statusy i widoczność bez wdrożenia frontendu.',
  },
  sections: [],
  categories: shopCategories,
};

export const fallbackProducts: ProductSummary[] = [
  {
    id: 'hay-1',
    name: 'Siano łąkowe',
    description: 'Przykładowy produkt do sprawdzenia ścieżki koszyka.',
    priceCents: 2499,
    availability: 'AVAILABLE',
    availableImmediately: true,
    supportsFoundation: true,
    tags: ['siano', 'naturalne', 'królik'],
    categorySlug: 'siano',
    image: { src: 'assets/products/hay.png', alt: 'Paczka siana łąkowego' },
    gallery: [
      { src: 'assets/products/hay.png', alt: 'Paczka siana łąkowego' },
      { src: 'assets/products/hay-detail.png', alt: 'Zbliżenie na siano łąkowe' },
      { src: 'assets/products/hay-pack.png', alt: 'Opakowanie siana łąkowego' },
    ],
    rating: { average: 0, count: 0, userValue: null },
  },
  {
    id: 'branches-1',
    name: 'Gałązki jabłoni',
    description: 'Miejsce na opis, warianty i informacje żywieniowe.',
    priceCents: 1850,
    availability: 'AVAILABLE',
    availableImmediately: true,
    supportsFoundation: false,
    tags: ['gałązki', 'jabłoń', 'gryzaki'],
    categorySlug: 'galazki',
    image: { src: 'assets/products/branches.png', alt: 'Pęczek gałązek jabłoni' },
    gallery: [
      { src: 'assets/products/branches.png', alt: 'Pęczek gałązek jabłoni' },
      { src: 'assets/products/branches-detail.png', alt: 'Zbliżenie na gałązki jabłoni' },
      { src: 'assets/products/branches-pack.png', alt: 'Opakowanie gałązek jabłoni' },
    ],
    rating: { average: 0, count: 0, userValue: null },
  },
  {
    id: 'herbs-1',
    name: 'Mieszanka ziół',
    description: 'Docelowo produkt będzie miał tłumaczenia i tagi.',
    priceCents: 3100,
    availability: 'UNAVAILABLE',
    availableImmediately: false,
    supportsFoundation: true,
    tags: ['zioła', 'mieszanka'],
    categorySlug: 'ziola',
    image: { src: 'assets/products/herbs.png', alt: 'Mieszanka ziół dla królików' },
    gallery: [
      { src: 'assets/products/herbs.png', alt: 'Mieszanka ziół dla królików' },
      { src: 'assets/products/herbs-detail.png', alt: 'Zbliżenie na mieszankę ziół' },
      { src: 'assets/products/herbs-pack.png', alt: 'Opakowanie mieszanki ziół' },
    ],
    rating: { average: 0, count: 0, userValue: null },
  },
];

export const fallbackProductDetail = (id: string): ProductDetail => {
  const product = fallbackProducts.find((entry) => entry.id === id) ?? fallbackProducts[0];

  return {
    ...product,
    longGallery: product.gallery,
    longDescription: 'Szczegółowy opis produktu będzie zarządzany w CMS. Ten widok rezerwuje miejsce na galerię, parametry, warianty, zalecenia i informacje prawne.',
    properties: ['Produkt testowy', 'Dane z CMS', 'Gotowe pod warianty i media'],
    comments: [],
  };
};

export const fallbackCategoryContent = (slug: string): CategoryContent => ({
  eyebrow: 'Kategoria sklepu',
  title: slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' '),
  body: 'Listing produktów jest zasilany z CMS i backendu. Na razie pokazujemy miejsce pod filtr, sortowanie i produkty.',
  tags: [],
  filters: ['Dostępne od ręki', 'Polecane dla królików', 'Wspiera fundację'],
  products: fallbackProducts,
});

export const fallbackCheckoutContent: CheckoutContent = {
  steps: ['Koszyk', 'Dane', 'Dostawa', 'Płatność', 'Podsumowanie'],
};
