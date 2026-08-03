import { computed, Injectable, signal } from '@angular/core';
import { toPriceCents } from './price.pipe';
import { ProductImage, ProductRating } from './cms-content';

export interface CartItem {
  id: string;
  name: string;
  quantity: number;
  priceCents: number;
  description?: string;
  availability?: 'AVAILABLE' | 'UNAVAILABLE';
  availableImmediately?: boolean;
  supportsFoundation?: boolean;
  tags?: string[];
  image?: ProductImage;
  gallery?: ProductImage[];
  longGallery?: ProductImage[];
  rating?: ProductRating;
}

type CartInput = Omit<CartItem, 'quantity' | 'priceCents'> & {
  price?: number;
  priceCents?: number;
};

@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly itemsState = signal<CartItem[]>([]);

  readonly items = this.itemsState.asReadonly();
  readonly itemCount = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));
  readonly totalCents = computed(() => this.items().reduce((sum, item) => sum + item.quantity * item.priceCents, 0));

  quantityFor(id: string): number {
    return this.items().find((item) => item.id === id)?.quantity ?? 0;
  }

  addItem(item: CartInput, quantity = 1): void {
    const cartItem = { ...item, priceCents: toPriceCents(item) };

    this.itemsState.update((items) => {
      const existing = items.find((entry) => entry.id === cartItem.id);

      if (!existing) {
        return [...items, { ...cartItem, quantity }];
      }

      return items.map((entry) =>
        entry.id === cartItem.id ? { ...entry, quantity: entry.quantity + quantity } : entry,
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

  clear(): void {
    this.itemsState.set([]);
  }
}
