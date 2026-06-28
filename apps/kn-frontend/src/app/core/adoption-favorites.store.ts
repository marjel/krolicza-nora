import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { AuthStore } from './auth.store';

const FAVORITES_STORAGE_PREFIX = 'krolicza-nora-adoption-favorites';

@Injectable({ providedIn: 'root' })
export class AdoptionFavoritesStore {
  private readonly auth = inject(AuthStore);
  private readonly favoriteSlugs = signal<string[]>([]);
  private activeStorageKey = '';

  readonly slugs = this.favoriteSlugs.asReadonly();
  readonly count = computed(() => this.favoriteSlugs().length);

  constructor() {
    effect(() => {
      const username = this.auth.user()?.username ?? 'anonymous';
      const key = this.storageKey(username);
      if (key !== this.activeStorageKey) {
        this.activeStorageKey = key;
        this.favoriteSlugs.set(this.read(key));
      }
    });
  }

  isFavorite(slug: string): boolean {
    return this.favoriteSlugs().includes(slug);
  }

  toggle(slug: string): void {
    const next = this.isFavorite(slug)
      ? this.favoriteSlugs().filter((favoriteSlug) => favoriteSlug !== slug)
      : [...this.favoriteSlugs(), slug];

    this.favoriteSlugs.set(next);
    this.persist(next);
  }

  private persist(slugs: string[]): void {
    try {
      this.storage?.setItem(this.activeStorageKey || this.storageKey(this.auth.user()?.username ?? 'anonymous'), JSON.stringify(slugs));
    } catch {
      // Local storage can be unavailable in private/embedded contexts. Favorites stay in memory then.
    }
  }

  private read(key: string): string[] {
    try {
      const raw = this.storage?.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string') : [];
    } catch {
      this.storage?.removeItem(key);
      return [];
    }
  }

  private storageKey(username: string): string {
    return `${FAVORITES_STORAGE_PREFIX}:${username}`;
  }

  private get storage(): Storage | null {
    return typeof localStorage === 'undefined' ? null : localStorage;
  }
}
