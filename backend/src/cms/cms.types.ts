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
