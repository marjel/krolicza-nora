export interface CategoryNode {
  label: string;
  slug: string;
  description?: string;
  status?: 'active' | 'future';
  tags?: string[];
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
  sections: CmsAsideContent[];
}

export interface CmsPageContent {
  slug: string;
  template?: string;
  slideshowEnabled?: boolean;
  slideshowIntervalSeconds?: number;
  recommendedProductsIntervalSeconds?: number;
  slideshow?: CmsSlideshowSlide[];
  eyebrow: string;
  title: string;
  body: string;
  main?: CmsContentBlock;
  rightBlock?: CmsAsideContent | null;
  sections: CmsAsideContent[];
}

export interface CmsContentBlock {
  body: string;
  image?: ProductImage | null;
  imageDescription?: string | null;
  buttons?: Array<{ label: string; url: string }>;
  imageAlign?: 'left' | 'right' | 'top' | 'top_left' | 'top_right';
  imageSizeMode?: 'width' | 'height';
  imageMaxSize?: number | null;
  buttonsAlign?: 'left' | 'right';
}

export interface CmsSlideshowSlide {
  src: string;
  alt: string;
  textPosition: 'top-left' | 'top-right' | 'bottom-right' | 'bottom-left' | 'center';
  buttonPosition: 'above' | 'right' | 'below' | 'left';
  body: string;
  button?: { label: string; url: string } | null;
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
  main?: CmsContentBlock;
  rightBlock?: CmsAsideContent | null;
  sections: CmsAsideContent[];
  categories: CategoryNode[];
  slideshowEnabled?: boolean;
  slideshowIntervalSeconds?: number;
  recommendedProductsIntervalSeconds?: number;
  slideshow?: CmsSlideshowSlide[];
}

export interface ProductSummary {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  stock?: number;
  availability: 'AVAILABLE' | 'UNAVAILABLE';
  availableImmediately: boolean;
  supportsFoundation: boolean;
  tags?: string[];
  categorySlug: string;
  categoryLabel?: string;
  image: ProductImage;
  gallery: ProductImage[];
  rating: ProductRating;
}

export interface ProductRating {
  average: number;
  count: number;
  userValue: number | null;
}

export interface ProductComment {
  id: number;
  parentId: number | null;
  author: string;
  body: string;
  createdAt: string;
  upVotes: number;
  downVotes: number;
  userVote: 1 | -1 | null;
  replies: ProductComment[];
}

export interface ProductImage {
  src: string;
  alt: string;
}

export interface ProductDetail extends ProductSummary {
  longDescription: string;
  properties: string[];
  longGallery: ProductImage[];
  comments: ProductComment[];
}

export interface CategoryContent {
  eyebrow: string;
  title: string;
  body: string;
  tags: string[];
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
  sections: CmsAsideContent[];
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
