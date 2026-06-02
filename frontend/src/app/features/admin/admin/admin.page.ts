import { FormsModule } from '@angular/forms';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';

import { AdminApiService, AdminCategory, AdminPage, AdminProduct, AdminSnapshot } from './admin-api.service';

@Component({
  selector: 'app-admin-page',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTabsModule],
  templateUrl: './admin.page.html',
})
export class AdminPageComponent {
  private readonly adminApi = inject(AdminApiService);

  protected readonly snapshot = signal<AdminSnapshot | null>(null);
  protected readonly selectedPageSlug = signal<string | null>(null);
  protected readonly selectedCategorySlug = signal<string | null>(null);
  protected readonly selectedProductSku = signal<string | null>(null);
  protected readonly status = signal('Ładowanie danych CMS...');

  protected readonly selectedPage = computed(() =>
    this.snapshot()?.pages.find((page) => page.slug === this.selectedPageSlug()) ?? this.snapshot()?.pages[0],
  );
  protected readonly selectedCategory = computed(() =>
    this.snapshot()?.categories.find((category) => category.slug === this.selectedCategorySlug()) ?? this.snapshot()?.categories[0],
  );
  protected readonly selectedProduct = computed(() =>
    this.snapshot()?.products.find((product) => product.sku === this.selectedProductSku()) ?? this.snapshot()?.products[0],
  );

  constructor() {
    this.reload();
  }

  protected reload(): void {
    this.status.set('Ładowanie danych CMS...');
    this.adminApi.getSnapshot().subscribe({
      next: (snapshot) => {
        this.snapshot.set(snapshot);
        this.selectedPageSlug.set(snapshot.pages[0]?.slug ?? null);
        this.selectedCategorySlug.set(snapshot.categories[0]?.slug ?? null);
        this.selectedProductSku.set(snapshot.products[0]?.sku ?? null);
        this.status.set(snapshot.error ?? 'Dane CMS gotowe do edycji.');
      },
      error: () => this.status.set('Nie udało się pobrać danych CMS. Sprawdź backend i DATABASE_URL.'),
    });
  }

  protected savePage(page: AdminPage): void {
    this.status.set(`Zapis strony ${page.slug}...`);
    this.adminApi.savePage(page).subscribe({
      next: () => this.status.set(`Zapisano stronę ${page.slug}.`),
      error: () => this.status.set(`Nie udało się zapisać strony ${page.slug}.`),
    });
  }

  protected saveCategory(category: AdminCategory): void {
    this.status.set(`Zapis kategorii ${category.slug}...`);
    this.adminApi.saveCategory(category).subscribe({
      next: () => this.status.set(`Zapisano kategorię ${category.slug}.`),
      error: () => this.status.set(`Nie udało się zapisać kategorii ${category.slug}.`),
    });
  }

  protected saveProduct(product: AdminProduct): void {
    this.status.set(`Zapis produktu ${product.sku}...`);
    this.adminApi.saveProduct(product).subscribe({
      next: () => this.status.set(`Zapisano produkt ${product.sku}.`),
      error: () => this.status.set(`Nie udało się zapisać produktu ${product.sku}.`),
    });
  }

  protected addProductMedia(product: AdminProduct): void {
    product.media.push({ src: '', alt: '', kind: 'IMAGE' });
  }

  protected removeProductMedia(product: AdminProduct, index: number): void {
    product.media.splice(index, 1);
  }
}
