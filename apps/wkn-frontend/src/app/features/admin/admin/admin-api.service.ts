import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { forkJoin, map } from 'rxjs';

import { CMS_API_BASE_URL } from '../../../core/content-api.service';
import { COMMERCE_API_BASE_URL } from '../../../core/commerce-api.service';

export interface AdminTranslation {
  eyebrow?: string | null;
  title?: string | null;
  body?: string | null;
  label?: string | null;
  description?: string | null;
  name?: string | null;
  longDescription?: string | null;
  shortBody?: string | null;
  longBody?: string | null;
  properties?: string[] | null;
  linkLabel?: string | null;
  linkUrl?: string | null;
}

export interface AdminPageSection {
  key: string;
  icon?: string | null;
  position: number;
  area?: 'RIGHT' | 'SECTION';
  translations: Record<string, AdminTranslation>;
  media: AdminMedia[];
}

export interface AdminPage {
  slug: string;
  template: string;
  isPublished: boolean;
  slideshowEnabled?: boolean;
  slideshowIntervalSeconds?: number;
  recommendedProductsIntervalSeconds?: number;
  slideshow?: AdminSlideshowSlide[];
  shortImageSrc?: string | null;
  shortImageAlt?: string | null;
  shortImagePosition?: 'LEFT' | 'RIGHT' | 'TOP' | 'BOTTOM';
  translations: Record<string, AdminTranslation>;
  sections: AdminPageSection[];
}

export interface AdminArticleComment {
  id: number;
  articleSlug: string;
  author: string;
  body: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface AdminCategory {
  id: number;
  slug: string;
  parentId?: number | null;
  parentSlug?: string | null;
  label: string;
  description?: string | null;
  tags: string[];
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
  availability: 'AVAILABLE' | 'UNAVAILABLE';
  availableImmediately: boolean;
  supportsFoundation: boolean;
  tags: string[];
  translations: Record<string, AdminTranslation>;
  media: AdminMedia[];
}

export interface AdminAsset {
  id: number;
  folderId?: number | null;
  folderSlug?: string | null;
  name: string;
  src: string;
  alt?: string | null;
  kind?: string;
}

export interface AdminAssetFolder {
  id: number;
  parentId?: number | null;
  parentSlug?: string | null;
  slug: string;
  name: string;
  position: number;
}

export interface AdminMenuItem {
  id: number;
  parentId?: number | null;
  area: 'MAIN' | 'UTILITY';
  label: string;
  path: string;
  icon: string;
  position: number;
  translations: Record<string, AdminTranslation>;
}

export interface AdminMedia {
  assetId?: number;
  folderId?: number | null;
  folderSlug?: string | null;
  name?: string;
  src: string;
  alt: string;
  kind?: string;
  usage?: 'SHORT' | 'LONG' | 'BOTH';
  position?: number;
}

export interface AdminSnapshot {
  dbConfigured: boolean;
  error?: string;
  pages: AdminPage[];
  categories: AdminCategory[];
  products: AdminProduct[];
  assets: AdminAsset[];
  assetFolders: AdminAssetFolder[];
  articleComments: AdminArticleComment[];
  menuItems: AdminMenuItem[];
}

export interface AdminSlideshowSlide {
  assetId?: number | null;
  name?: string | null;
  src: string;
  alt: string;
  textPosition: 'TOP_LEFT' | 'TOP_RIGHT' | 'BOTTOM_RIGHT' | 'BOTTOM_LEFT' | 'CENTER';
  buttonPosition: 'ABOVE' | 'RIGHT' | 'BELOW' | 'LEFT';
  position: number;
  translations: Record<string, { body: string; buttonLabel: string; buttonUrl: string }>;
}

type ContentAdminSnapshot = Omit<AdminSnapshot, 'categories' | 'products'>;

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(CMS_API_BASE_URL);
  private readonly commerceBaseUrl = inject(COMMERCE_API_BASE_URL);

  getSnapshot() {
    return forkJoin({
      content: this.http.get<ContentAdminSnapshot>(`${this.baseUrl}/admin/snapshot`),
      commerce: this.http.get<Pick<AdminSnapshot, 'dbConfigured' | 'categories' | 'products'>>(`${this.commerceBaseUrl}/admin/snapshot`),
    }).pipe(map(({ content, commerce }) => ({
      ...content,
      dbConfigured: content.dbConfigured && commerce.dbConfigured,
      categories: commerce.categories,
      products: commerce.products,
    })));
  }

  updateMenuItemLabel(path: string, label: string, language = 'pl') {
    return this.http.put(`${this.baseUrl}/admin/menu-items/label`, { path, label, language });
  }

  savePage(page: AdminPage & { parentPath?: string }) {
    return this.http.put(`${this.baseUrl}/admin/pages/${page.slug}`, page);
  }

  createPage(page: Partial<AdminPage> & { slug: string; template: string }) {
    return this.http.post(`${this.baseUrl}/admin/pages`, page);
  }

  deletePage(slug: string) {
    return this.http.delete(`${this.baseUrl}/admin/pages/${slug}`);
  }

  createArticle(article: Partial<AdminPage> & { slug: string }) {
    return this.http.post(`${this.baseUrl}/admin/articles`, article);
  }

  moderateArticleComment(id: number, status: AdminArticleComment['status']) {
    return this.http.put(`${this.baseUrl}/admin/article-comments/${id}/status`, { status });
  }

  saveCategory(category: AdminCategory) {
    return this.http.put(`${this.commerceBaseUrl}/admin/categories/${category.slug}`, category);
  }

  createCategory(category: Partial<AdminCategory> & { slug: string }) {
    return this.http.post(`${this.commerceBaseUrl}/admin/categories`, category);
  }

  deleteCategory(slug: string) {
    return this.http.delete(`${this.commerceBaseUrl}/admin/categories/${slug}`);
  }

  saveProduct(product: AdminProduct) {
    return this.http.put(`${this.commerceBaseUrl}/admin/products/${product.sku}`, product);
  }

  createProduct(product: Partial<AdminProduct> & { sku: string }) {
    return this.http.post(`${this.commerceBaseUrl}/admin/products`, product);
  }

  deleteProduct(sku: string) {
    return this.http.delete(`${this.commerceBaseUrl}/admin/products/${sku}`);
  }

  createAsset(asset: { name: string; src: string; alt?: string | null; kind?: string; folderId?: number | null; folderSlug?: string | null }) {
    return this.http.post(`${this.baseUrl}/admin/assets`, asset);
  }

  uploadAsset(file: File, asset: { name?: string; alt?: string; folderSlug?: string | null }) {
    const body = new FormData();
    body.append('file', file);
    body.append('name', asset.name || file.name);
    body.append('alt', asset.alt || asset.name || file.name);
    if (asset.folderSlug) body.append('folderSlug', asset.folderSlug);

    return this.http.post(`${this.baseUrl}/admin/assets/upload`, body);
  }

  saveAsset(asset: AdminAsset) {
    return this.http.put(`${this.baseUrl}/admin/assets/${asset.id}`, asset);
  }

  deleteAsset(id: number) {
    return this.http.delete(`${this.baseUrl}/admin/assets/${id}`);
  }

  createAssetFolder(folder: { slug: string; name: string; parentSlug?: string | null; position?: number }) {
    return this.http.post(`${this.baseUrl}/admin/asset-folders`, folder);
  }
}
