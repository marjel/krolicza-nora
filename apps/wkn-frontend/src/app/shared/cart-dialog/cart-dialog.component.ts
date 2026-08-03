import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { CartStore } from '../../core/cart.store';
import { PricePipe } from '../../core/price.pipe';
import { CartLineComponent } from '../cart-line/cart-line.component';
import { SurfaceCardComponent } from '../surface-card/surface-card.component';

@Component({
  selector: 'app-cart-dialog',
  imports: [CartLineComponent, MatButtonModule, MatDialogModule, MatIconModule, PricePipe, RouterLink, SurfaceCardComponent],
  templateUrl: './cart-dialog.component.html',
  styleUrl: './cart-dialog.component.css',
})
export class CartDialogComponent {
  protected readonly cart = inject(CartStore);
  private readonly dialogRef = inject(MatDialogRef<CartDialogComponent>);

  protected close(): void {
    this.dialogRef.close();
  }

  protected lineTotal(item: { priceCents: number; quantity: number }): number {
    return item.priceCents * item.quantity;
  }
}
