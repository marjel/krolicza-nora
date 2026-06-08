import { AdminPage } from './admin-api.service';

export interface ContentPageOption {
  depth: number;
  label: string;
  page: AdminPage;
}

export interface FolderOption {
  depth: number;
  name: string;
  slug: string;
}
