import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { CartStore } from '../../core/cart.store';

@Component({
  selector: 'app-cart-page',
  imports: [MatButtonModule, MatIconModule, RouterLink],
  templateUrl: './cart.page.html',
})
export class CartPage { protected readonly cart = inject(CartStore); }
