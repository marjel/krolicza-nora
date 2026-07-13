export interface NavLink {
  label: string;
  path: string;
  icon: string;
  featured?: boolean;
  children?: NavLink[];
}
