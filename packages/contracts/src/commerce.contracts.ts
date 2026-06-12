export interface CatalogCategory {
  label: string;
  slug: string;
  description?: string;
  status?: 'active' | 'future';
  children?: CatalogCategory[];
}

export interface ProductImage {
  src: string;
  alt: string;
}

export interface ProductSummary {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  stock: number;
  tags: string[];
  categorySlug: string;
  image: ProductImage;
  gallery: ProductImage[];
}

export interface ProductDetail extends ProductSummary {
  longDescription: string;
  properties: string[];
}
