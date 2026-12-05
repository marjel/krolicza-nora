export interface SocialProfile {
  network: 'facebook' | 'instagram' | 'youtube';
  name: string;
  handle: string;
  description: string;
  url: string;
}

/** The foundation's official profiles, shown on the "Media społecznościowe" page. */
export const FOUNDATION_SOCIAL_PROFILES: SocialProfile[] = [
  {
    network: 'facebook',
    name: 'Facebook',
    handle: 'Fundacja Królicza Nora',
    description: 'Aktualności, interwencje i króliki szukające domu.',
    url: 'https://www.facebook.com/profile.php?id=61571878157420',
  },
  {
    network: 'instagram',
    name: 'Instagram',
    handle: '@kroliczanora2025',
    description: 'Zdjęcia i relacje z życia naszych królików.',
    url: 'https://www.instagram.com/kroliczanora2025/',
  },
  {
    network: 'youtube',
    name: 'YouTube',
    handle: '@kroliczanorapoznan',
    description: 'Filmy o opiece nad królikami i naszych podopiecznych.',
    url: 'https://www.youtube.com/@kroliczanorapoznan',
  },
];
