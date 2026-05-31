import { Injectable } from '@nestjs/common';

import { navigation, products, shopCategories } from './cms.seed';

@Injectable()
export class CmsService {
  getNavigation() {
    return navigation;
  }

  getHomePage() {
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

  getShop() {
    return {
      eyebrow: 'W Króliczej Norze',
      title: 'Sklep ma być szybki, czytelny i mocno wyeksponowany.',
      body: 'Kategorie są przygotowane jako drzewo CMS. Te same działy, na przykład siano i gałązki, mogą być widoczne w kilku miejscach menu bez duplikowania danych produktowych.',
      calloutTitle: 'Kategorie zarządzane z backendu',
      calloutBody: 'Administrator zmieni kolejność, nazwy, statusy i widoczność bez wdrożenia frontendu.',
      categories: shopCategories,
    };
  }

  getCategory(slug: string) {
    return {
      title: this.humanize(slug),
      body: 'Listing produktów jest zasilany z CMS i backendu. Na razie pokazujemy miejsce pod filtr, sortowanie i produkty.',
      filters: ['Dostępne od ręki', 'Polecane dla królików', 'Wspiera fundację'],
      products,
    };
  }

  getCheckout() {
    return {
      steps: ['Koszyk', 'Dane', 'Dostawa', 'Płatność', 'Podsumowanie'],
    };
  }

  private humanize(slug: string): string {
    return slug
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
}
