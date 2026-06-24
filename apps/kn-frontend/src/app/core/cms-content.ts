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
  sections: CmsAsideContent[];
}

export interface CmsPageContent {
  slug: string;
  template: string;
  eyebrow: string;
  title: string;
  body: string;
  tags?: CmsContentTag[];
  main?: CmsContentBlock;
  rightBlock?: CmsAsideContent | null;
  sections: CmsAsideContent[];
}

export interface CmsContentBlock {
  body: string;
  image?: (ProductImage & { description?: string | null }) | null;
  imageDescription?: string | null;
  buttons?: Array<{ label: string; url: string }>;
  imageAlign?: 'left' | 'right' | 'top' | 'top_left' | 'top_right';
  imageSizeMode?: 'width' | 'height';
  imageMaxSize?: number | null;
  buttonsAlign?: 'left' | 'right';
  tags?: CmsContentTag[];
}

export interface CmsAsideContent {
  key?: string;
  title: string;
  body: string;
  icon?: string | null;
  image?: (ProductImage & { description?: string | null }) | null;
  imageDescription?: string | null;
  linkLabel?: string;
  linkUrl?: string;
  buttons?: Array<{ label: string; url: string }>;
  imageAlign?: 'left' | 'right' | 'top' | 'top_left' | 'top_right';
  imageSizeMode?: 'width' | 'height';
  imageMaxSize?: number | null;
  buttonsAlign?: 'left' | 'right';
  tags?: CmsContentTag[];
}

export interface CmsContentTag {
  slug: string;
  label: string;
  group?: string | null;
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
  image: (ProductImage & { description?: string | null }) | null;
  imagePosition: 'left' | 'right' | 'top' | 'bottom';
  imageSizeMode?: 'width' | 'height';
  imageMaxSize?: number | null;
  tags?: CmsContentTag[];
  updatedAt: string;
}

export interface BlogContent {
  eyebrow: string;
  title: string;
  body: string;
  tags?: CmsContentTag[];
  main?: CmsContentBlock;
  rightBlock?: CmsAsideContent | null;
  sections: CmsAsideContent[];
  articles: BlogArticleSummary[];
}

export interface BlogArticleContent {
  slug: string;
  eyebrow: string;
  title: string;
  body: string;
  tags?: CmsContentTag[];
  main?: CmsContentBlock;
  rightBlock?: CmsAsideContent | null;
  updatedAt: string | null;
  sections: CmsAsideContent[];
  comments: BlogArticleComment[];
  rating: { average: number; count: number; userValue: number | null };
}

export interface BlogArticleComment {
  id: number;
  parentId?: number | null;
  author: string;
  body: string;
  createdAt: string;
  upVotes: number;
  downVotes: number;
  userVote: number | null;
  replies: BlogArticleComment[];
}
