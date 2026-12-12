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

export interface CmsImage {
  id?: string;
  src: string;
  alt: string;
  description?: string | null;
  name?: string | null;
  title?: string | null;
  caption?: string | null;
  width?: number | null;
  height?: number | null;
  mimeType?: string | null;
  size?: number | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  /** Crop point in percent from the left/top (rabbit photos); tiles crop around it. */
  focusX?: number | null;
  focusY?: number | null;
}

/** CSS object-position for a photo with an optional crop point (centre by default). */
export function imageFocus(image: { focusX?: number | null; focusY?: number | null } | null | undefined): string {
  return `${image?.focusX ?? 50}% ${image?.focusY ?? 50}%`;
}


export interface CmsPageContent {
  slug: string;
  template: string;
  slideshowEnabled?: boolean;
  slideshowIntervalSeconds?: number;
  slideshow?: CmsSlideshowSlide[];
  eyebrow: string;
  title: string;
  body: string;
  tags?: CmsContentTag[];
  main?: CmsContentBlock;
  rightBlock?: CmsAsideContent | null;
  sections: CmsAsideContent[];
}

export interface CmsSlideshowSlide {
  src: string;
  alt: string;
  focusX?: number | null;
  focusY?: number | null;
  textPosition: 'top-left' | 'top-right' | 'bottom-right' | 'bottom-left' | 'center';
  buttonPosition: 'above' | 'right' | 'below' | 'left';
  body: string;
  button?: { label: string; url: string } | null;
}

export interface CmsContentBlock {
  body: string;
  image?: (CmsImage & { description?: string | null }) | null;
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
  image?: (CmsImage & { description?: string | null }) | null;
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

export interface BlogArticleSummary {
  slug: string;
  eyebrow: string;
  title: string;
  excerpt: string;
  image: (CmsImage & { description?: string | null }) | null;
  imagePosition: 'left' | 'right' | 'top' | 'bottom';
  imageSizeMode?: 'width' | 'height';
  imageMaxSize?: number | null;
  tags?: CmsContentTag[];
  updatedAt: string;
  /** Date shown and used for ordering (set by hand for older posts). */
  publishedAt?: string | null;
  author?: string | null;
  isPublished?: boolean;
  facebookPermalink?: string | null;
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
  publishedAt?: string | null;
  author?: string | null;
  isPublished?: boolean;
  facebookPermalink?: string | null;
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

export type AdoptionHomeType = 'temporary' | 'permanent';

export interface AdoptionDisease {
  slug: string;
  label: string;
  description?: string;
}

export interface AdoptionRabbit {
  name: string;
  birthDate?: string | null;
  sex: 'female' | 'male' | 'unknown';
  isVaccinated: boolean;
  isCastrated: boolean;
  hasDiseases: boolean;
  diseases: AdoptionDisease[];
  homeType?: AdoptionHomeType;
  homeTypes?: AdoptionHomeType[];
  seekingSince?: string | null;
  description: string;
  story?: string;
  traits?: string[];
  funFacts?: string;
  favoriteTreat?: string;
  images: CmsImage[];
}

export type AdoptionSection = 'adoption' | 'resident' | 'outside' | 'adopted';

export interface AdoptionUpdate {
  publishedAt: string;
  body: string;
  image: CmsImage | null;
}

export interface AdoptionListing {
  slug: string;
  title: string;
  names: string[];
  organization: string;
  location?: string;
  regionSlug?: string;
  contactEmail?: string;
  contactPhone?: string | null;
  section?: AdoptionSection;
  availableFrom?: string;
  availabilityNote?: string;
  adoptedAt?: string;
  adoptedNote?: string;
  facebookUrl?: string;
  lastUpdateAt?: string | null;
  updates?: AdoptionUpdate[];
  rabbits: AdoptionRabbit[];
  updatedAt: string | null;
}

export interface AdoptionRegion {
  slug: string;
  label: string;
  position?: number;
}

export interface AdoptionsContent {
  eyebrow: string;
  title: string;
  body: string;
  regions?: AdoptionRegion[];
  listings: AdoptionListing[];
}

export type AnimalOrganizationType = 'foundation' | 'association' | 'foster-home';

export interface AnimalOrganization {
  slug: string;
  name: string;
  shortName?: string | null;
  type: AnimalOrganizationType;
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
  updatedAt?: string | null;
}
