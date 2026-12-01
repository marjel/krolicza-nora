// Public petition contracts (docs/petitions/specyfikacja-modulu.md, section 4).
// No personal data of signatories may ever appear in these types.

export type PetitionPublicStatus = 'ACTIVE' | 'CLOSED' | 'ARCHIVED';

export interface PetitionListItem {
  slug: string;
  status: PetitionPublicStatus;
  title: string;
  summary: string;
  version: number;
  publishedAt: string;
  confirmedCount: number;
}

export interface PetitionList {
  items: PetitionListItem[];
  page: number;
  pageSize: number;
  total: number;
}

export interface PetitionRecipientDto {
  name: string;
  description: string | null;
  address: string | null;
  websiteUrl: string | null;
}

export interface PetitionDetail {
  slug: string;
  status: PetitionPublicStatus;
  versionId: number;
  version: number;
  title: string;
  summary: string;
  content: string;
  contentHash: string;
  recipients: PetitionRecipientDto[];
  pdfUrl: string | null;
  publishedAt: string;
  closedAt: string | null;
  confirmedCount: number;
  privacyNoticeVersion: string;
}

export interface PetitionStats {
  versionId: number;
  confirmedCount: number;
  asOf: string;
}

export interface SignPetitionRequest {
  petitionVersionId: number;
  firstName: string;
  lastName: string;
  email: string;
  city?: string;
  countryCode?: string;
  supportDeclared: true;
  processingConsent: true;
  adultDeclared: true;
  privacyNoticeVersion: string;
  updatesConsent?: boolean;
}

export interface PetitionAccepted {
  status: 'ACCEPTED';
  message: string;
}

export interface PetitionTokenRequest {
  token: string;
}

export interface PetitionEmailRequest {
  slug: string;
  email: string;
}

/** Error codes translated by the frontend; messages are never shown verbatim. */
export type PetitionErrorCode =
  | 'PETITION_NOT_FOUND'
  | 'PETITION_VALIDATION'
  | 'PETITION_VERSION_OUTDATED'
  | 'PETITION_CLOSED'
  | 'PETITION_RATE_LIMITED'
  | 'PETITION_TOKEN_INVALID'
  | 'PETITION_VERSION_INACTIVE'
  | 'PETITION_UNAVAILABLE';

export interface PetitionError {
  code: PetitionErrorCode;
  fields?: string[];
}
