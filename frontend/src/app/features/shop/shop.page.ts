import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { shopCategories } from '../../core/catalog.data';

@Component({
  selector: 'app-shop-page',
  imports: [RouterLink],
  template: `
    <section class="hero-page shop-hero" aria-labelledby="shop-title"><div class="hero-copy"><p class="eyebrow">W Kr&oacute;liczej Norze</p><h1 id="shop-title">Sklep ma by&#x107; szybki, czytelny i mocno wyeksponowany.</h1><p>Kategorie s&#x105; przygotowane jako drzewo CMS. Te same dzia&#x142;y, na przyk&#x142;ad siano i ga&#x142;&#x105;zki, mog&#x105; by&#x107; widoczne w kilku miejscach menu bez duplikowania danych produktowych.</p><div class="hero-actions"><a class="primary-action" routerLink="/koszyk">Koszyk</a><a class="secondary-action" routerLink="/zamowienie">Kreator zam&oacute;wienia</a></div></div><aside class="hero-callout"><h2>Kategorie zarz&#x105;dzane z backendu</h2><p>Docelowo administrator zmieni kolejno&#x15B;&#x107;, nazwy, statusy i widoczno&#x15B;&#x107; bez wdro&#x17C;enia frontendu.</p></aside></section>
    <section class="content-band" aria-labelledby="categories-title"><div class="section-heading"><p class="eyebrow">Katalog</p><h2 id="categories-title">Struktura sklepu</h2></div><div class="category-tree">@for (category of categories; track category.slug) { <article><div class="category-heading"><h3>{{ category.label }}</h3>@if (category.status === 'future') { <span>W przysz&#x142;o&#x15B;ci</span> }</div><a [routerLink]="['/sklep/kategoria', category.slug]">Otw&oacute;rz kategori&#x119;</a>@if (category.children?.length) { <ul>@for (child of category.children; track child.slug) { <li><a [routerLink]="['/sklep/kategoria', child.slug]">{{ child.label }}</a></li> }</ul> }</article> }</div></section>
  `,
})
export class ShopPage { protected readonly categories = shopCategories; }
