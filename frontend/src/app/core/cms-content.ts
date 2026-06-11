export interface CategoryNode {
  label: string;
  slug: string;
  description?: string;
  status?: 'active' | 'future';
  children?: CategoryNode[];
}

export interface NavLink {
  label: string;
  path: string;
  icon: string;
  featured?: boolean;
  children?: NavLink[];
}

export interface NavigationContent {
  main: NavLink[];
  utility: NavLink[];
}

export interface HomeContent {
  eyebrow: string;
  title: string;
  body: string;
  missionTitle: string;
  missionBody: string;
  sections: Array<CmsAsideContent>;
}

export interface CmsPageContent {
  slug: string;
  eyebrow: string;
  title: string;
  body: string;
  sections: CmsAsideContent[];
}

export interface CmsAsideContent {
  key?: string;
  title: string;
  body: string;
  icon?: string | null;
  image?: ProductImage | null;
  linkLabel?: string;
  linkUrl?: string;
}

export interface ShopContent {
  eyebrow: string;
  title: string;
  body: string;
  callout: CmsAsideContent | null;
  categories: CategoryNode[];
}

export interface ProductSummary {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  stock?: number;
  tags?: string[];
  categorySlug: string;
  image: ProductImage;
  gallery: ProductImage[];
}

export interface ProductImage {
  src: string;
  alt: string;
}

export interface ProductDetail extends ProductSummary {
  longDescription: string;
  properties: string[];
}

export interface CategoryContent {
  title: string;
  body: string;
  filters: string[];
  products: ProductSummary[];
}

export interface CheckoutContent {
  steps: string[];
}

export interface BlogArticleSummary {
  slug: string;
  eyebrow: string;
  title: string;
  excerpt: string;
  image: ProductImage | null;
  imagePosition: 'left' | 'right' | 'top' | 'bottom';
  updatedAt: string;
}

export interface BlogContent {
  eyebrow: string;
  title: string;
  body: string;
  articles: BlogArticleSummary[];
}

export interface BlogArticleContent {
  slug: string;
  eyebrow: string;
  title: string;
  body: string;
  updatedAt: string | null;
  sections: CmsAsideContent[];
  comments: Array<{ id: number; author: string; body: string; createdAt: string }>;
  rating: { average: number; count: number; userValue: number | null };
}
