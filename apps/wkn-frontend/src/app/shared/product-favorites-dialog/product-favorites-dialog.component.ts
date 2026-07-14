import { Component, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { forkJoin, of, switchMap } from 'rxjs';

import { ContentApiService } from '../../core/content-api.service';
import { PricePipe } from '../../core/price.pipe';
import { ProductFavoritesStore } from '../../core/product-favorites.store';

@Component({
  selector: 'app-product-favorites-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule, PricePipe, RouterLink],
  templateUrl: './product-favorites-dialog.component.html',
  styleUrl: './product-favorites-dialog.component.css',
})
export class ProductFavoritesDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<ProductFavoritesDialogComponent>);
  private readonly contentApi = inject(ContentApiService);
  protected readonly favorites = inject(ProductFavoritesStore);
  protected readonly products = toSignal(toObservable(this.favorites.ids).pipe(
    switchMap((ids) => ids.length ? forkJoin(ids.map((id) => this.contentApi.getProduct(id))) : of([])),
  ), { initialValue: [] });

  protected remove(id: string): void { this.favorites.toggle(id); }
  protected close(): void { this.dialogRef.close(); }
}
