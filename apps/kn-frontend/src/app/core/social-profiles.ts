import { CmsAsideContent } from './cms-content';

export type SocialNetwork = 'facebook' | 'instagram' | 'youtube' | 'tiktok' | 'other';

export interface SocialProfile {
  network: SocialNetwork;
  name: string;
  description: string;
  handle: string;
  url: string;
}

const NETWORKS: Array<{ network: SocialNetwork; host: RegExp }> = [
  { network: 'facebook', host: /(^|\.)(facebook\.com|fb\.com)$/ },
  { network: 'instagram', host: /(^|\.)instagram\.com$/ },
  { network: 'youtube', host: /(^|\.)(youtube\.com|youtu\.be)$/ },
  { network: 'tiktok', host: /(^|\.)tiktok\.com$/ },
];

/**
 * The foundation's profiles are the sections of the CMS page "media-spolecznosciowe":
 * title = network name, body = description, button label = handle, button link = profile URL.
 * The section icon may name the network; otherwise it is read from the link.
 */
export function socialProfilesFrom(sections: CmsAsideContent[]): SocialProfile[] {
  return sections
    .filter((section) => section.linkUrl)
    .map((section) => ({
      network: networkOf(section),
      name: section.title,
      description: section.body,
      handle: section.linkLabel ?? '',
      url: section.linkUrl ?? '',
    }));
}

function networkOf(section: CmsAsideContent): SocialNetwork {
  const named = NETWORKS.find(({ network }) => network === section.icon?.trim().toLowerCase());
  if (named) return named.network;

  try {
    const host = new URL(section.linkUrl ?? '').hostname.toLowerCase();
    return NETWORKS.find(({ host: pattern }) => pattern.test(host))?.network ?? 'other';
  } catch {
    return 'other';
  }
}
