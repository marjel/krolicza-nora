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
  sections: Array<{
    title: string;
    body: string;
    icon: string;
  }>;
}

export interface ShopContent {
  eyebrow: string;
  title: string;
  body: string;
  calloutTitle: string;
  calloutBody: string;
  categories: CategoryNode[];
}

export interface ProductSummary {
  id: string;
  name: string;
  description: string;
  priceCents: number;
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
