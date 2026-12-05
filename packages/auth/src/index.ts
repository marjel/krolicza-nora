export type UserRole = 'admin' | 'user';
export type UserScope =
  | 'content:read'
  | 'content:write'
  | 'cms:admin'
  | 'blog:comment'
  | 'commerce:order'
  | 'commerce:manage'
  | 'commerce:addresses'
  | 'social:profile'
  | 'social:rabbit'
  | 'social:post';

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
