import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { ContentApiService } from '../../../core/content-api.service';
import { fallbackShopContent } from '../../../core/cms-fallback.data';
import { SurfaceCardComponent } from '../../../shared/surface-card/surface-card.component';

@Component({
  selector: 'app-shop-page',
  imports: [MatIconModule, RouterLink, SurfaceCardComponent],
  templateUrl: './shop.page.html',
})
export class ShopPage {
  private readonly contentApi = inject(ContentApiService);
  protected readonly content = toSignal(this.contentApi.getShop(), { initialValue: fallbackShopContent });
}
