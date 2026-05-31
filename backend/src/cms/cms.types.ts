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
  price: number;
}
