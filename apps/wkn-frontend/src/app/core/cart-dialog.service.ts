import { Injectable, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import { CartDialogComponent } from '../shared/cart-dialog/cart-dialog.component';

@Injectable({ providedIn: 'root' })
export class CartDialogService {
  private readonly dialog = inject(MatDialog);
  readonly isOpen = signal(false);

  open(): void {
    if (this.isOpen()) {
      return;
    }

    this.isOpen.set(true);
    this.dialog
      .open(CartDialogComponent, {
        ariaLabel: 'Koszyk',
        autoFocus: false,
        panelClass: 'cart-dialog-panel',
        width: 'min(76rem, calc(100vw - 2rem))',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .subscribe(() => this.isOpen.set(false));
  }
}
