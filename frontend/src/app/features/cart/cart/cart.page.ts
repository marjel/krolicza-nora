import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { CartStore } from '../../../core/cart.store';
import { PricePipe } from '../../../core/price.pipe';

@Component({
  selector: 'app-cart-page',
  imports: [MatButtonModule, MatIconModule, PricePipe, RouterLink],
  templateUrl: './cart.page.html',
})
export class CartPage {
  protected readonly cart = inject(CartStore);
}
