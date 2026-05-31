import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';
import { map, switchMap } from 'rxjs';

import { CartStore } from '../../core/cart.store';
import { fallbackCategoryContent } from '../../core/cms-fallback.data';
import { ContentApiService } from '../../core/content-api.service';

@Component({
  selector: 'app-category-page',
  imports: [MatButtonModule, MatCheckboxModule, MatIconModule],
  templateUrl: './category.page.html',
})
export class CategoryPage {
  private readonly route = inject(ActivatedRoute);
  private readonly contentApi = inject(ContentApiService);
  protected readonly cart = inject(CartStore);
  protected readonly content = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get('slug') ?? 'kategoria'),
      switchMap((slug) => this.contentApi.getCategory(slug)),
    ),
    { initialValue: fallbackCategoryContent(this.route.snapshot.paramMap.get('slug') ?? 'kategoria') },
  );
}
