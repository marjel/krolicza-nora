import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { ContentApiService } from '../../../core/content-api.service';
import { CartDialogService } from '../../../core/cart-dialog.service';
import { fallbackShopContent } from '../../../core/cms-fallback.data';
import { SurfaceCardComponent } from '../../../shared/surface-card/surface-card.component';
import { ContentAsideComponent } from '../../../shared/content-aside/content-aside.component';

@Component({
  selector: 'app-shop-page',
  imports: [MatButtonModule, MatIconModule, RouterLink, SurfaceCardComponent, ContentAsideComponent],
  templateUrl: './shop.page.html',
})
export class ShopPage {
  private readonly contentApi = inject(ContentApiService);
  protected readonly cartDialog = inject(CartDialogService);
  protected readonly content = toSignal(this.contentApi.getShop(), { initialValue: fallbackShopContent });
}
