export type UserRole = 'admin' | 'user';
export type UserScope =
  | 'content:read'
  | 'content:write'
  | 'blog:comment'
  | 'commerce:order'
  | 'commerce:manage'
  | 'commerce:addresses';

export interface SessionUser {
  id: string;
  username: string;
  email?: string;
  token?: string;
  role: UserRole;
  scopes: UserScope[];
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
