import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { CartStore } from '../../../core/cart.store';
import { fallbackCheckoutContent } from '../../../core/cms-fallback.data';
import { ContentApiService } from '../../../core/content-api.service';
import { PricePipe } from '../../../core/price.pipe';

@Component({
  selector: 'app-checkout-page',
  imports: [MatIconModule, PricePipe, RouterLink],
  templateUrl: './checkout.page.html',
})
export class CheckoutPage {
  private readonly contentApi = inject(ContentApiService);
  protected readonly cart = inject(CartStore);
  protected readonly content = toSignal(this.contentApi.getCheckout(), { initialValue: fallbackCheckoutContent });
}
