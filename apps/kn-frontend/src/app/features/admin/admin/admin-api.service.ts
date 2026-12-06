import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, throwError } from 'rxjs';

import { AuthStore } from '../../../core/auth.store';
import { CMS_API_BASE_URL } from '../../../core/content-api.service';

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
  buttons?: AdminContentButton[] | null;
}

export interface AdminContentButton {
  label: string;
  url: string;
}

export interface AdminTag {
  id: number;
  slug: string;
  label: string;
  group?: string | null;
  position: number;
}

export interface AdminRegion {
  id: number;
  slug: string;
  label: string;
  position: number;
}

export interface AdminRabbitDisease {
  id: number;
  slug: string;
  label: string;
  description?: string | null;
  position: number;
}

export interface AdminAdoptionRabbit {
  id?: number;
  name: string;
  birthDate?: string | null;
  sex: 'female' | 'male' | 'unknown';
  homeType: 'temporary' | 'permanent';
  seekingSince: string;
  isVaccinated: boolean;
  isCastrated: boolean;
  hasDiseases?: boolean;
  diseaseSlugs?: string[];
  diseases?: Array<{ slug: string; label: string; description?: string | null }>;
  description: string;
  images: AdminMedia[];
}

export interface AdminOrganization {
  slug: string;
  name: string;
  shortName?: string | null;
  type: 'foundation' | 'association' | 'foster-home';
  acceptsRabbits: boolean;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  street?: string | null;
  buildingNo?: string | null;
  apartmentNo?: string | null;
  postalCode?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isVisible?: boolean;
  position?: number;
}

export interface AdminAdoptionListing {
  slug: string;
  title: string;
  names?: string[];
  organization: string;
  location?: string | null;
  regionSlug?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  isPublished?: boolean;
  position?: number;
  rabbits: AdminAdoptionRabbit[];
  updatedAt?: string | null;
}
export interface AdminPageSection {
  key: string;
  icon?: string | null;
  position: number;
  area?: 'SECTION' | 'RIGHT';
  imageAlign?: 'TOP' | 'TOP_LEFT' | 'TOP_RIGHT' | 'LEFT' | 'RIGHT';
  imageSizeMode?: 'WIDTH' | 'HEIGHT';
  imageMaxSize?: number | null;
  buttonsAlign?: 'LEFT' | 'RIGHT';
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
  shortImageDescription?: string | null;
  shortImagePosition?: 'LEFT' | 'RIGHT' | 'TOP' | 'BOTTOM';
  shortImageSizeMode?: 'WIDTH' | 'HEIGHT';
  shortImageMaxSize?: number | null;
  shortImageFocusX?: number;
  shortImageFocusY?: number;
  mainImageSrc?: string | null;
  mainImageAlt?: string | null;
  mainImageDescription?: string | null;
  mainImageAlign?: 'TOP' | 'TOP_LEFT' | 'TOP_RIGHT' | 'LEFT' | 'RIGHT';
  mainImageSizeMode?: 'WIDTH' | 'HEIGHT';
  mainImageMaxSize?: number | null;
  mainImageFocusX?: number;
  mainImageFocusY?: number;
  mainButtonsAlign?: 'LEFT' | 'RIGHT';
  /** Article author shown on the site; empty = the foundation. */
  author?: string | null;
  /** `YYYY-MM-DD`; publication date shown and used for ordering. */
  publishedAt?: string | null;
  tagSlugs?: string[];
  tags?: AdminTag[];
  translations: Record<string, AdminTranslation>;
  sections: AdminPageSection[];
}

export interface AdminSlideshowSlide {
  assetId?: number | null;
  name?: string | null;
  src: string;
  alt: string;
  focusX?: number;
  focusY?: number;
  textPosition: 'TOP_LEFT' | 'TOP_RIGHT' | 'BOTTOM_RIGHT' | 'BOTTOM_LEFT' | 'CENTER';
  buttonPosition: 'ABOVE' | 'RIGHT' | 'BELOW' | 'LEFT';
  position: number;
  translations: Record<string, {
    body: string;
    buttonLabel: string;
    buttonUrl: string;
  }>;
}

export interface AdminArticleComment {
  id: number;
  parentId?: number | null;
  articleSlug: string;
  author: string;
  body: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  isHidden?: boolean;
  createdAt: string;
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
  description?: string | null;
  kind?: string;
  usage?: 'SHORT' | 'LONG' | 'BOTH';
  position?: number;
  focusX?: number;
  focusY?: number;
}

export interface AdminSnapshot {
  dbConfigured: boolean;
  error?: string;
  pages: AdminPage[];
  assets: AdminAsset[];
  assetFolders: AdminAssetFolder[];
  articleComments: AdminArticleComment[];
  menuItems: AdminMenuItem[];
  tags: AdminTag[];
  regions: AdminRegion[];
  adoptionListings: AdminAdoptionListing[];
  rabbitDiseases: AdminRabbitDisease[];
  organizations: AdminOrganization[];
}

export interface SearchConsoleStatsRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface SearchConsoleStats {
  siteUrl: string;
  startDate: string;
  endDate: string;
  dimensions: string[];
  rows: SearchConsoleStatsRow[];
  totals: {
    clicks: number;
    impressions: number;
    ctr: number;
  };
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly baseUrl = inject(CMS_API_BASE_URL);

  getSnapshot() {
    return this.http.get<AdminSnapshot>(`${this.baseUrl}/admin/snapshot`);
  }

  getSearchConsoleStats(params: {
    startDate?: string;
    endDate?: string;
    dimensions?: string[];
    rowLimit?: number;
  }) {
    return this.http.get<SearchConsoleStats>(`${this.baseUrl}/admin/search-console`, {
      headers: this.authHeaders(),
      params: {
        ...(params.startDate ? { startDate: params.startDate } : {}),
        ...(params.endDate ? { endDate: params.endDate } : {}),
        dimensions: (params.dimensions?.length ? params.dimensions : ['query']).join(','),
        rowLimit: String(params.rowLimit ?? 25),
      },
    });
  }

  updateMenuItemLabel(path: string, label: string, language = 'pl') {
    return this.http.put(`${this.baseUrl}/admin/menu-items/label`, { path, label, language });
  }

  deleteMenuItem(path: string) {
    return this.http.request('delete', `${this.baseUrl}/admin/menu-items`, { body: { path } });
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

  saveAdoptionListing(listing: AdminAdoptionListing) {
    return this.http.put(`${this.baseUrl}/admin/adoptions/${listing.slug}`, listing);
  }

  createAdoptionListing(listing: Partial<AdminAdoptionListing> & { slug: string; title: string }) {
    return this.http.post(`${this.baseUrl}/admin/adoptions`, listing);
  }

  deleteAdoptionListing(slug: string) {
    return this.http.delete(`${this.baseUrl}/admin/adoptions/${slug}`);
  }

  saveOrganization(organization: AdminOrganization) {
    return this.http.put(`${this.baseUrl}/admin/organizations/${organization.slug}`, organization, { headers: this.authHeaders() });
  }

  createOrganization(organization: Partial<AdminOrganization> & { slug: string; name: string }) {
    return this.http.post(`${this.baseUrl}/admin/organizations`, organization, { headers: this.authHeaders() });
  }

  deleteOrganization(slug: string) {
    return this.http.delete(`${this.baseUrl}/admin/organizations/${slug}`, { headers: this.authHeaders() });
  }
  createArticle(article: Partial<AdminPage> & { slug: string }) {
    return this.http.post(`${this.baseUrl}/admin/articles`, article);
  }

  moderateArticleComment(id: number, status: AdminArticleComment['status']) {
    return this.http.put(`${this.baseUrl}/admin/article-comments/${id}/status`, { status });
  }

  setArticleCommentVisibility(id: number, isHidden: boolean) {
    return this.http.put(`${this.baseUrl}/admin/article-comments/${id}/visibility`, { isHidden });
  }

  deleteArticleComment(id: number) {
    return this.http.delete(`${this.baseUrl}/admin/article-comments/${id}`);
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

  private authHeaders(): HttpHeaders {
    const token = this.auth.user()?.token;
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
