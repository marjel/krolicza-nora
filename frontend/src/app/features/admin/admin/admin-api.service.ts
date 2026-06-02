import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { CMS_API_BASE_URL } from '../../../core/content-api.service';

export interface AdminTranslation {
  eyebrow?: string | null;
  title?: string | null;
  body?: string | null;
  label?: string | null;
  description?: string | null;
  name?: string | null;
  longDescription?: string | null;
  properties?: string[] | null;
}

export interface AdminPageSection {
  key: string;
  icon?: string | null;
  position: number;
  translations: Record<string, AdminTranslation>;
}

export interface AdminPage {
  slug: string;
  template: string;
  isPublished: boolean;
  translations: Record<string, AdminTranslation>;
  sections: AdminPageSection[];
}

export interface AdminCategory {
  slug: string;
  label: string;
  description?: string | null;
  status: 'ACTIVE' | 'FUTURE';
  position: number;
  isVisible: boolean;
  translations: Record<string, AdminTranslation>;
}

export interface AdminProduct {
  sku: string;
  slug: string;
  categorySlug?: string;
  name: string;
  description?: string | null;
  priceCents: number;
  stock: number;
  isActive: boolean;
  translations: Record<string, AdminTranslation>;
  media: Array<{ src: string; alt: string; kind?: string; position?: number }>;
}

export interface AdminSnapshot {
  dbConfigured: boolean;
  error?: string;
  pages: AdminPage[];
  categories: AdminCategory[];
  products: AdminProduct[];
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(CMS_API_BASE_URL);

  getSnapshot() {
    return this.http.get<AdminSnapshot>(`${this.baseUrl}/admin/snapshot`);
  }

  savePage(page: AdminPage) {
    return this.http.put(`${this.baseUrl}/admin/pages/${page.slug}`, page);
  }

  saveCategory(category: AdminCategory) {
    return this.http.put(`${this.baseUrl}/admin/categories/${category.slug}`, category);
  }

  saveProduct(product: AdminProduct) {
    return this.http.put(`${this.baseUrl}/admin/products/${product.sku}`, product);
  }
}
