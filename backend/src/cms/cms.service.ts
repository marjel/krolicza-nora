import { Injectable } from '@nestjs/common';

import { navigation, products, shopCategories } from './cms.seed';
import { CategoryNode, NavLink, ProductDetail } from './cms.types';

@Injectable()
export class CmsService {
  getNavigation(language: string) {
    if (this.isEnglish(language)) {
      const localizedCategories = this.localizeCategories(shopCategories);

      return {
        main: [
          {
            label: 'Królicza Nora',
            path: '/',
            icon: 'home',
            children: [
              { label: 'Mission', path: '/#misja', icon: 'eco' },
              { label: 'Foster animals', path: '/#tymczasy', icon: 'pets' },
              { label: 'Social media', path: '/#media-spolecznosciowe', icon: 'share' },
              { label: 'Video', path: '/#wideo', icon: 'smart_display' },
            ],
          },
          {
            label: 'In The Rabbit Burrow',
            path: '/sklep',
            icon: 'storefront',
            featured: true,
            children: this.categoriesToNavLinks(localizedCategories),
          },
          { label: 'Blog', path: '/blog', icon: 'article' },
          {
            label: 'Foundation',
            path: '/fundacja',
            icon: 'volunteer_activism',
            children: [
              { label: 'Maczek Rabbit Burrow Foundation', path: '/fundacja#fundacja-kroliczej-nory', icon: 'volunteer_activism' },
              { label: 'Statute', path: '/fundacja#statut', icon: 'gavel' },
              { label: 'Rabbits for adoption', path: '/fundacja#adopcje', icon: 'pets' },
            ],
          },
          { label: 'Contact', path: '/kontakt', icon: 'mail' },
        ],
        utility: [
          { label: 'Account', path: '/konto', icon: 'account_circle' },
          { label: 'Accessibility', path: '/dostepnosc', icon: 'accessibility_new' },
        ],
      };
    }

    return navigation;
  }

  getHomePage(language: string) {
    if (this.isEnglish(language)) {
      return {
        eyebrow: 'Królicza Nora',
        title: 'The main site and gateway to the shop.',
        body: 'This is where we will tell the story of the mission, foster care, adoptions and everyday work. The shop will be the main buying path, while the whole service supports mindful animal care.',
        missionTitle: 'Mission',
        missionBody: 'We do not promote cages or pens. The shop and content will support welfare, movement, diet and thoughtful care.',
        sections: [
          { title: 'Mission', body: 'Values, sales rules and educational content aligned with animal welfare.', icon: 'eco' },
          { title: 'Foster animals', body: 'Profiles, needs and current status for animals in temporary care.', icon: 'pets' },
          { title: 'Social media', body: 'A CMS-managed place for channels and social activity.', icon: 'share' },
          { title: 'Video', body: 'Selected YouTube videos managed from the admin panel.', icon: 'smart_display' },
        ],
      };
    }

    return {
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
  }

  getShop(language: string) {
    if (this.isEnglish(language)) {
      return {
        eyebrow: 'In The Rabbit Burrow',
        title: 'The shop should be fast, clear and strongly exposed.',
        body: 'Categories are prepared as a CMS tree. Shared sections can appear in several menu places without duplicating product data.',
        calloutTitle: 'Backend-managed categories',
        calloutBody: 'The administrator will change order, names, statuses and visibility without a frontend deployment.',
        categories: this.localizeCategories(shopCategories),
      };
    }

    return {
      eyebrow: 'W Króliczej Norze',
      title: 'Sklep ma być szybki, czytelny i mocno wyeksponowany.',
      body: 'Kategorie są przygotowane jako drzewo CMS. Te same działy, na przykład siano i gałązki, mogą być widoczne w kilku miejscach menu bez duplikowania danych produktowych.',
      calloutTitle: 'Kategorie zarządzane z backendu',
      calloutBody: 'Administrator zmieni kolejność, nazwy, statusy i widoczność bez wdrożenia frontendu.',
      categories: shopCategories,
    };
  }

  getCategory(slug: string, language: string) {
    if (this.isEnglish(language)) {
      return {
        title: this.humanize(slug),
        body: 'Product listings are powered by the CMS and backend. This view already reserves space for filters, sorting and products.',
        filters: ['Available now', 'Recommended for rabbits', 'Supports the foundation'],
        products,
      };
    }

    return {
      title: this.humanize(slug),
      body: 'Listing produktów jest zasilany z CMS i backendu. Na razie pokazujemy miejsce pod filtr, sortowanie i produkty.',
      filters: ['Dostępne od ręki', 'Polecane dla królików', 'Wspiera fundację'],
      products,
    };
  }

  getProduct(id: string, language: string): ProductDetail {
    const product = products.find((entry) => entry.id === id) ?? products[0];

    return {
      ...product,
      longDescription: this.isEnglish(language)
        ? 'Detailed product content will be managed in the CMS. This view reserves space for gallery, parameters, variants, recommendations and legal information.'
        : 'Szczegółowy opis produktu będzie zarządzany w CMS. Ten widok rezerwuje miejsce na galerię, parametry, warianty, zalecenia i informacje prawne.',
      properties: this.isEnglish(language)
        ? ['Test product', 'CMS-powered data', 'Ready for variants and media']
        : ['Produkt testowy', 'Dane z CMS', 'Gotowe pod warianty i media'],
    };
  }

  getCheckout(language: string) {
    return {
      steps: this.isEnglish(language)
        ? ['Cart', 'Details', 'Delivery', 'Payment', 'Summary']
        : ['Koszyk', 'Dane', 'Dostawa', 'Płatność', 'Podsumowanie'],
    };
  }

  private humanize(slug: string): string {
    return slug
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  private isEnglish(language: string): boolean {
    return language.toLowerCase().startsWith('en');
  }

  private categoriesToNavLinks(categories: CategoryNode[]): NavLink[] {
    return categories.map((category) => ({
      label: category.label,
      path: `/sklep/kategoria/${category.slug}`,
      icon: category.status === 'future' ? 'schedule' : 'chevron_right',
      children: category.children ? this.categoriesToNavLinks(category.children) : undefined,
    }));
  }

  private localizeCategories(categories: CategoryNode[]): CategoryNode[] {
    const labels: Record<string, string> = {
      akcesoria: 'Accessories',
      bawelna: 'Cotton bedding',
      celuloza: 'Cellulose bedding',
      domki: 'Houses',
      figurki: 'Figurines',
      galazki: 'Branches',
      granulaty: 'Pellets',
      higiena: 'Hygiene',
      'karma-ratunkowa': 'Recovery food',
      'kawie-domowe': 'Guinea pigs',
      korzenie: 'Roots',
      ksiazka: 'Book',
      kroliki: 'Rabbits',
      'kroliki-galazki': 'Branches',
      'kroliki-siano': 'Hay',
      kuwety: 'Litter boxes',
      kwiaty: 'Flowers',
      lampki: 'Lamps',
      'lozeczka-i-dywaniki': 'Beds and rugs',
      malpy: 'Humans',
      maty: 'Mats',
      miarki: 'Measuring cups',
      miski: 'Bowls',
      mieszanki: 'Mixes',
      naczynia: 'Tableware',
      nasiona: 'Seeds',
      owoce: 'Fruit',
      papugi: 'Parrots',
      parownice: 'Steam cleaners',
      'pasniki-i-kuwetopasniki': 'Hay racks and litter-rack boxes',
      pellet: 'Pellet litter',
      'plyn-na-odklaczanie': 'Hairball support liquid',
      podklady: 'Pads',
      poduszki: 'Pillows',
      probiotyki: 'Probiotics',
      przysmaki: 'Treats',
      siano: 'Hay',
      'srodki-do-czyszczenia': 'Cleaning products',
      'srodki-do-dezynfekcji': 'Disinfectants',
      strzykawki: 'Syringes',
      suplementy: 'Supplements',
      szynszyle: 'Chinchillas',
      tunele: 'Tunnels',
      witaminy: 'Vitamins',
      zabawki: 'Toys',
      ziola: 'Herbs',
      'ziola-jednorodne': 'Single herbs',
    };

    const descriptions: Record<string, string> = {
      galazki: 'Safe branches and natural chews.',
      kroliki: 'Complete product catalogue for rabbits.',
      malpy: 'Products for humans that support the shop and foundation mission.',
      siano: 'Base and specialist hay.',
    };

    return categories.map((category) => ({
      ...category,
      label: labels[category.slug] ?? category.label,
      description: descriptions[category.slug] ?? category.description,
      children: category.children ? this.localizeCategories(category.children) : undefined,
    }));
  }
}
