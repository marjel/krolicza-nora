import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { ContentApiService } from '../../../core/content-api.service';
import { CartDialogService } from '../../../core/cart-dialog.service';
import { fallbackShopContent } from '../../../core/cms-fallback.data';
import { ContentAsideComponent } from '@krolicza-nora/ui';
import { ShopSlideshowComponent } from './shop-slideshow.component';

@Component({
  selector: 'app-shop-page',
  imports: [MatButtonModule, MatIconModule, RouterLink, ContentAsideComponent, ShopSlideshowComponent],
  templateUrl: './shop.page.html',
})
export class ShopPage {
  private readonly contentApi = inject(ContentApiService);
  protected readonly cartDialog = inject(CartDialogService);
  protected readonly content = toSignal(this.contentApi.getShop(), { initialValue: fallbackShopContent });
}
