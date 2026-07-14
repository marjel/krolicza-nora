import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { AuthStore } from './auth.store';

const STORAGE_PREFIX = 'w-kroliczej-norze-product-favorites';

@Injectable({ providedIn: 'root' })
export class ProductFavoritesStore {
  private readonly auth = inject(AuthStore);
  private readonly favoriteIds = signal<string[]>([]);
  private activeStorageKey = '';
  readonly ids = this.favoriteIds.asReadonly();
  readonly count = computed(() => this.favoriteIds().length);

  constructor() {
    effect(() => {
      const key = `${STORAGE_PREFIX}:${this.auth.user()?.username ?? 'anonymous'}`;
      if (key === this.activeStorageKey) return;
      this.activeStorageKey = key;
      this.favoriteIds.set(this.read(key));
    });
  }

  isFavorite(id: string): boolean { return this.favoriteIds().includes(id); }

  toggle(id: string): void {
    const next = this.isFavorite(id) ? this.favoriteIds().filter((item) => item !== id) : [...new Set([...this.favoriteIds(), id])];
    this.favoriteIds.set(next);
    try { this.storage?.setItem(this.activeStorageKey, JSON.stringify(next)); } catch { /* Favorites remain in memory. */ }
  }

  private read(key: string): string[] {
    try {
      const parsed = JSON.parse(this.storage?.getItem(key) ?? '[]');
      return Array.isArray(parsed) ? [...new Set(parsed.filter((item): item is string => typeof item === 'string'))] : [];
    } catch { return []; }
  }

  private get storage(): Storage | null { return typeof localStorage === 'undefined' ? null : localStorage; }
}
