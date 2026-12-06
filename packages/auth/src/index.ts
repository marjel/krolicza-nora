export type UserRole = 'admin' | 'user';
export type UserScope =
  | 'content:read'
  | 'content:write'
  | 'cms:admin'
  | 'blog:comment'
  | 'blog:manage'
  | 'adoptions:manage'
  | 'analytics:read'
  | 'commerce:order'
  | 'commerce:manage'
  | 'commerce:addresses'
  | 'social:profile'
  | 'social:rabbit'
  | 'social:post';

export type AccessPresetId = 'user' | 'publisher' | 'cms_editor' | 'commerce' | 'admin';

export interface AccessPreset {
  id: AccessPresetId;
  label: string;
  description: string;
  role: UserRole;
  scopes: UserScope[];
  placeholder?: boolean;
}

export const STANDARD_USER_SCOPES: UserScope[] = [
  'content:read',
  'blog:comment',
  'commerce:order',
  'commerce:addresses',
];

export const ELEVATED_SCOPES: Array<{ scope: UserScope; label: string; description: string }> = [
  { scope: 'blog:manage', label: 'Blog i szkice', description: 'Tworzenie, edycja i publikacja artykułów oraz synchronizacja z Facebookiem.' },
  { scope: 'adoptions:manage', label: 'Adopcje i króliki', description: 'Dodawanie i edycja ogłoszeń adopcyjnych, królików i organizacji.' },
  { scope: 'cms:admin', label: 'Edycja stron CMS', description: 'Edycja stron stałych, nawigacji, mediów i petycji.' },
  { scope: 'analytics:read', label: 'Search Console', description: 'Podgląd statystyk Google Search Console.' },
  { scope: 'commerce:manage', label: 'Sklep (w przygotowaniu)', description: 'Zarządzanie produktami i zamówieniami po uruchomieniu sklepu.' },
];

export const ACCESS_LEVEL_PRESETS: AccessPreset[] = [
  {
    id: 'user',
    label: 'Użytkownik',
    description: 'Zwykłe konto bez uprawnień redakcyjnych.',
    role: 'user',
    scopes: [...STANDARD_USER_SCOPES],
  },
  {
    id: 'publisher',
    label: 'Publikujący',
    description: 'Zarządzanie blogiem (w tym szkicami z FB) oraz adopcjami i królikami — bez edycji samej strony.',
    role: 'user',
    scopes: [...STANDARD_USER_SCOPES, 'blog:manage', 'adoptions:manage'],
  },
  {
    id: 'cms_editor',
    label: 'Redaktor CMS',
    description: 'Pełna edycja stron, menu, bloga, adopcji i statystyk — bez zarządzania użytkownikami.',
    role: 'user',
    scopes: [...STANDARD_USER_SCOPES, 'cms:admin', 'blog:manage', 'adoptions:manage', 'analytics:read'],
  },
  {
    id: 'commerce',
    label: 'Sklep (w przygotowaniu)',
    description: 'Zarezerwowany poziom dostępu do obsługi sklepu po jego włączeniu.',
    role: 'user',
    scopes: [...STANDARD_USER_SCOPES, 'commerce:manage'],
    placeholder: true,
  },
  {
    id: 'admin',
    label: 'Administrator',
    description: 'Pełny dostęp do całego systemu, panelu użytkowników, zdrowia serwera i dziennika zdarzeń.',
    role: 'admin',
    scopes: [...STANDARD_USER_SCOPES, 'cms:admin', 'blog:manage', 'adoptions:manage', 'analytics:read', 'commerce:manage'],
  },
];

export interface SessionUser {
  id: string;
  username: string;
  email?: string;
  token?: string;
  role: UserRole;
  scopes: UserScope[];
  socialTermsAcceptedAt?: string | null;
  profile?: {
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
    city?: string | null;
    deliveryAddresses?: Array<{
      id: string;
      label: string;
      street: string;
      postalCode: string;
      city: string;
    }>;
  };
}
