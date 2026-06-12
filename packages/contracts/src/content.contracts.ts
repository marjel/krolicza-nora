export interface LocalizedContentSection {
  key: string;
  icon?: string;
  title: string;
  body: string;
  linkLabel?: string;
  linkUrl?: string;
  image?: { src: string; alt: string } | null;
}
