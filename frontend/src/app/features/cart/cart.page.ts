import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartStore } from '../../core/cart.store';

@Component({
  selector: 'app-cart-page',
  imports: [RouterLink],
  template: `
    <section class="content-band page-intro" aria-labelledby="cart-title"><p class="eyebrow">Koszyk</p><h1 id="cart-title">Koszyk i start kreatora zam&oacute;wienia</h1><p>Koszyk b&#x119;dzie obs&#x142;ugiwa&#x142; go&#x15B;cia, konto u&#x17C;ytkownika, merge po logowaniu i snapshot cen w zam&oacute;wieniu.</p></section>
    <section class="content-band checkout-shell" aria-label="Zawarto&#x15B;&#x107; koszyka"><div class="cart-lines">@for (item of cart.items(); track item.id) { <article><div><h2>{{ item.name }}</h2><p>{{ item.price }} z&#x142; x {{ item.quantity }}</p></div><div class="quantity-actions"><button type="button" (click)="cart.setQuantity(item.id, item.quantity - 1)">-</button><span>{{ item.quantity }}</span><button type="button" (click)="cart.setQuantity(item.id, item.quantity + 1)">+</button></div></article> }</div><aside class="order-summary"><h2>Podsumowanie</h2><p>Liczba produkt&oacute;w: {{ cart.itemCount() }}</p><strong>Razem: {{ cart.total().toFixed(2) }} z&#x142;</strong><a class="primary-action" routerLink="/zamowienie">Przejd&#x17A; do zam&oacute;wienia</a></aside></section>
  `,
})
export class CartPage { protected readonly cart = inject(CartStore); }
