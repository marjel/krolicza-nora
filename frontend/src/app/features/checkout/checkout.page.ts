import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartStore } from '../../core/cart.store';
import { checkoutSteps } from '../../core/catalog.data';

@Component({
  selector: 'app-checkout-page',
  imports: [RouterLink],
  template: `
    <section class="content-band page-intro" aria-labelledby="checkout-title"><p class="eyebrow">Kreator zam&oacute;wienia</p><h1 id="checkout-title">Checkout jako mocna strona sklepu</h1><p>Docelowo podzielimy go na dane klienta, dostaw&#x119;, p&#x142;atno&#x15B;ci, zgody prawne i finalne potwierdzenie.</p></section>
    <section class="content-band checkout-shell" aria-label="Kroki zam&oacute;wienia"><ol class="checkout-steps">@for (step of steps; track step; let index = $index) { <li [class.is-current]="index === 0">{{ step }}</li> }</ol><div class="checkout-panel"><h2>Aktualny koszyk</h2><p>{{ cart.itemCount() }} produkt&oacute;w, {{ cart.total().toFixed(2) }} z&#x142;.</p><p>Tu dojd&#x105; walidacje, dostawy, p&#x142;atno&#x15B;ci, dokumenty prawne i potwierdzenie na trwa&#x142;ym no&#x15B;niku.</p><a class="secondary-action" routerLink="/koszyk">Wr&oacute;&#x107; do koszyka</a></div></section>
  `,
})
export class CheckoutPage { protected readonly cart = inject(CartStore); protected readonly steps = checkoutSteps; }
