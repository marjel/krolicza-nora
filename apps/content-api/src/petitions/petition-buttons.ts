/**
 * Labels of the petition page buttons and extra links, edited in the admin
 * panel at any time. They are navigation, not part of the text people sign,
 * so changing them does not create a new petition version.
 */
export interface PetitionButtons {
  sign: string | null;
  download: string | null;
  withdraw: string | null;
  links: { label: string; url: string }[];
}

export const EMPTY_BUTTONS: PetitionButtons = {
  sign: null,
  download: null,
  withdraw: null,
  links: [],
};

const LABEL_MAX = 60;
const MAX_LINKS = 5;
/** Site paths ("/fundacja") or https addresses; no other schemes. */
const URL_PATTERN = /^(\/(?!\/)[^\s]{0,300}|https:\/\/[^\s]{3,300})$/;

/** Reads the admin input; returns null when it is invalid. */
export function readButtons(raw: unknown): PetitionButtons | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;
  const allowed = ['sign', 'download', 'withdraw', 'links'];
  if (Object.keys(input).some((key) => !allowed.includes(key))) return null;

  const label = (value: unknown): string | null | undefined => {
    if (value === undefined || value === null) return null;
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    if ([...trimmed].length > LABEL_MAX) return undefined;
    return trimmed || null;
  };

  const sign = label(input.sign);
  const download = label(input.download);
  const withdraw = label(input.withdraw);
  if (sign === undefined || download === undefined || withdraw === undefined) {
    return null;
  }

  const rawLinks = input.links ?? [];
  if (!Array.isArray(rawLinks) || rawLinks.length > MAX_LINKS) return null;
  const links: PetitionButtons['links'] = [];
  for (const item of rawLinks) {
    if (!item || typeof item !== 'object') return null;
    const { label: text, url, ...rest } = item as Record<string, unknown>;
    const linkLabel = label(text);
    if (Object.keys(rest).length || !linkLabel || typeof url !== 'string') {
      return null;
    }
    if (!URL_PATTERN.test(url.trim())) return null;
    links.push({ label: linkLabel, url: url.trim() });
  }

  return { sign, download, withdraw, links };
}

/** Stored JSON may be missing or from an older shape: always return a full object. */
export function storedButtons(value: unknown): PetitionButtons {
  return readButtons(value) ?? EMPTY_BUTTONS;
}
