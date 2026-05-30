import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { CartStore } from '../../core/cart.store';

@Component({
  selector: 'app-category-page',
  template: `
    <section class="content-band page-intro" aria-labelledby="category-title"><p class="eyebrow">Kategoria sklepu</p><h1 id="category-title">{{ title() }}</h1><p>Listing produkt&oacute;w b&#x119;dzie zasilany z CMS i backendu. Na razie pokazujemy miejsce pod filtr, sortowanie i produkty.</p></section>
    <section class="content-band split-layout" aria-label="Lista produkt&oacute;w"><aside class="filter-panel"><h2>Filtry</h2><label><input type="checkbox" /> Dost&#x119;pne od r&#x119;ki</label><label><input type="checkbox" /> Polecane dla kr&oacute;lik&oacute;w</label><label><input type="checkbox" /> Wspiera fundacj&#x119;</label></aside><div class="product-grid">@for (product of products; track product.id) { <article><p class="eyebrow">Produkt testowy</p><h2>{{ product.name }}</h2><p>{{ product.description }}</p><strong>{{ product.price }} z&#x142;</strong><button type="button" (click)="cart.addItem(product)">Dodaj do koszyka</button></article> }</div></section>
  `,
})
export class CategoryPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly cart = inject(CartStore);
  protected readonly title = computed(() => this.humanize(this.route.snapshot.paramMap.get('slug') ?? 'kategoria'));
  protected readonly products = [
    { id: 'hay-1', name: 'Siano \u0142\u0105kowe', description: 'Przyk\u0142adowy produkt do sprawdzenia \u015Bcie\u017Cki koszyka.', price: 24.99 },
    { id: 'branches-1', name: 'Ga\u0142\u0105zki jab\u0142oni', description: 'Miejsce na opis, warianty i informacje \u017Cywieniowe.', price: 18.5 },
    { id: 'herbs-1', name: 'Mieszanka zi\u00F3\u0142', description: 'Docelowo produkt b\u0119dzie mia\u0142 t\u0142umaczenia i tagi.', price: 31.0 },
  ];
  private humanize(slug: string): string { return slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' '); }
}
