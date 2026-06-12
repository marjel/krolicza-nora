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
  role: UserRole;
  scopes: UserScope[];
}
