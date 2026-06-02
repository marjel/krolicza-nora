import { computed, Injectable, signal } from '@angular/core';

export interface CartItem {
  id: string;
  name: string;
  quantity: number;
  priceCents: number;
}

@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly itemsState = signal<CartItem[]>([
    { id: 'starter-hay', name: 'Siano demonstracyjne', quantity: 1, priceCents: 2499 },
  ]);

  readonly items = this.itemsState.asReadonly();
  readonly itemCount = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));
  readonly totalCents = computed(() => this.items().reduce((sum, item) => sum + item.quantity * item.priceCents, 0));

  addItem(item: Omit<CartItem, 'quantity'>, quantity = 1): void {
    this.itemsState.update((items) => {
      const existing = items.find((entry) => entry.id === item.id);

      if (!existing) {
        return [...items, { ...item, quantity }];
      }

      return items.map((entry) =>
        entry.id === item.id ? { ...entry, quantity: entry.quantity + quantity } : entry,
      );
    });
  }

  setQuantity(id: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(id);
      return;
    }

    this.itemsState.update((items) =>
      items.map((item) => (item.id === id ? { ...item, quantity } : item)),
    );
  }

  removeItem(id: string): void {
    this.itemsState.update((items) => items.filter((item) => item.id !== id));
  }
}
