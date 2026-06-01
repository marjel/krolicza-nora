import { CategoryContent, CategoryNode, CheckoutContent, HomeContent, NavigationContent, ProductSummary, ShopContent } from './cms-content';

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

const categoryToNavLinks = (categories: CategoryNode[]): NavigationContent['main'] =>
  categories.map((category) => ({
    label: category.label,
    path: `/sklep/kategoria/${category.slug}`,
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
        { label: 'Misja', path: '/#misja', icon: 'eco' },
        { label: 'Zwierzaki na tymczasie', path: '/#tymczasy', icon: 'pets' },
        { label: 'Media społecznościowe', path: '/#media-spolecznosciowe', icon: 'share' },
        { label: 'Wideo', path: '/#wideo', icon: 'smart_display' },
      ],
    },
    {
      label: 'W Króliczej Norze',
      path: '/sklep',
      icon: 'storefront',
      featured: true,
      children: categoryToNavLinks(shopCategories),
    },
    { label: 'Blog', path: '/blog', icon: 'article' },
    {
      label: 'Fundacja',
      path: '/fundacja',
      icon: 'volunteer_activism',
      children: [
        { label: 'Fundacja Króliczej Nory im. Maczka', path: '/fundacja#fundacja-kroliczej-nory', icon: 'volunteer_activism' },
        { label: 'Statut', path: '/fundacja#statut', icon: 'gavel' },
        { label: 'Króliczki do adopcji', path: '/fundacja#adopcje', icon: 'pets' },
      ],
    },
    { label: 'Kontakt', path: '/kontakt', icon: 'mail' },
  ],
  utility: [
    { label: 'Konto', path: '/konto', icon: 'account_circle' },
    { label: 'Dostępność', path: '/dostepnosc', icon: 'accessibility_new' },
  ],
};

export const fallbackHomeContent: HomeContent = {
  eyebrow: 'Królicza Nora',
  title: 'Strona główna serwisu i wejście do sklepu.',
  body: 'Tu opowiemy o misji, tymczasach, adopcjach i codziennej pracy. Sklep W Króliczej Norze będzie najważniejszym miejscem zakupowym, ale cały serwis ma prowadzić do świadomej opieki nad zwierzętami.',
  missionTitle: 'Misja',
  missionBody: 'Nie promujemy klatek ani kojców. Sklep i treści będą wspierały dobrostan, ruch, dietę i mądrą opiekę.',
  sections: [
    { title: 'Misja', body: 'Wartości, zasady sprzedaży i treści edukacyjne zgodne z dobrostanem zwierząt.', icon: 'eco' },
    { title: 'Zwierzaki na tymczasie', body: 'Miejsce na profile zwierząt, opisy potrzeb i aktualny status.', icon: 'pets' },
    { title: 'Media społecznościowe', body: 'Agregacja aktywności i kanałów, które później podepniemy przez CMS.', icon: 'share' },
    { title: 'Wideo', body: 'Wybrane filmy z YouTube, zarządzane z panelu administratora.', icon: 'smart_display' },
  ],
};

export const fallbackShopContent: ShopContent = {
  eyebrow: 'W Króliczej Norze',
  title: 'Sklep ma być szybki, czytelny i mocno wyeksponowany.',
  body: 'Kategorie są przygotowane jako drzewo CMS. Te same działy, na przykład siano i gałązki, mogą być widoczne w kilku miejscach menu bez duplikowania danych produktowych.',
  calloutTitle: 'Kategorie zarządzane z backendu',
  calloutBody: 'Administrator zmieni kolejność, nazwy, statusy i widoczność bez wdrożenia frontendu.',
  categories: shopCategories,
};

export const fallbackProducts: ProductSummary[] = [
  { id: 'hay-1', name: 'Siano łąkowe', description: 'Przykładowy produkt do sprawdzenia ścieżki koszyka.', price: 24.99 },
  { id: 'branches-1', name: 'Gałązki jabłoni', description: 'Miejsce na opis, warianty i informacje żywieniowe.', price: 18.5 },
  { id: 'herbs-1', name: 'Mieszanka ziół', description: 'Docelowo produkt będzie miał tłumaczenia i tagi.', price: 31.0 },
];

export const fallbackCategoryContent = (slug: string): CategoryContent => ({
  title: slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' '),
  body: 'Listing produktów jest zasilany z CMS i backendu. Na razie pokazujemy miejsce pod filtr, sortowanie i produkty.',
  filters: ['Dostępne od ręki', 'Polecane dla królików', 'Wspiera fundację'],
  products: fallbackProducts,
});

export const fallbackCheckoutContent: CheckoutContent = {
  steps: ['Koszyk', 'Dane', 'Dostawa', 'Płatność', 'Podsumowanie'],
};
