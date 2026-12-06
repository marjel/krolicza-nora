import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  PetitionAccepted,
  PetitionErrorCode,
  PetitionList,
  PetitionStats,
  SignPetitionRequest,
} from '@krolicza-nora/contracts';
import { Observable } from 'rxjs';

import { AuthStore } from '../../core/auth.store';
import { CMS_API_BASE_URL } from '../../core/content-api.service';

export interface PetitionDetailView {
  slug: string;
  status: 'ACTIVE' | 'CLOSED' | 'ARCHIVED';
  versionId: number;
  version: number;
  title: string;
  summary: string;
  content: string;
  contentHash: string;
  coverImageUrl: string | null;
  buttons: PetitionButtons;
  recipients: { name: string; description: string | null; address: string | null; websiteUrl: string | null }[];
  pdfUrl: string | null;
  previousVersions: { version: number; title: string; publishedAt: string; pdfUrl: string | null }[];
  publishedAt: string;
  closedAt: string | null;
  confirmedCount: number;
  privacyNoticeVersion: string;
  documents: PetitionDocumentSummary[];
  notices: {
    privacyNotice: string;
    supportDeclaration: string;
    processingConsent: string;
    adultDeclaration: string;
    updatesConsent: string;
  };
}

export type PetitionDocumentKind = 'LEGISLATIVE_DRAFT' | 'JUSTIFICATION' | 'OTHER';

export interface PetitionDocumentSummary {
  slug: string;
  kind: PetitionDocumentKind;
  title: string;
  /** Name on the tab; editable in the panel without a new version. */
  tabLabel: string;
  statusLabel: string | null;
  version: number;
  publishedAt: string;
  pdfUrl: string | null;
}

/** Button labels and extra links of the petition page; null = default text. */
export interface PetitionButtons {
  sign: string | null;
  download: string | null;
  withdraw: string | null;
  links: { label: string; url: string }[];
}

export interface PetitionDocumentView extends PetitionDocumentSummary {
  content: string;
  contentHash: string | null;
  previousVersions: { version: number; title: string; statusLabel: string | null; publishedAt: string; pdfUrl: string | null }[];
}

export interface AdminPetitionDocumentVersion {
  id: number;
  version: number;
  title: string;
  statusLabel: string | null;
  content: string;
  contentHash: string | null;
  pdfHash: string | null;
  hasPdf: boolean;
  publishedAt: string | null;
}

export interface AdminPetitionDocument {
  id: number;
  slug: string;
  kind: PetitionDocumentKind;
  label: string | null;
  position: number;
  versions: AdminPetitionDocumentVersion[];
}

export type PetitionStatusValue = 'DRAFT' | 'ACTIVE' | 'CLOSED' | 'ARCHIVED';

export interface AdminPetitionSummary {
  id: number;
  slug: string;
  status: PetitionStatusValue;
  title: string;
  currentVersion: number | null;
  confirmedCount: number;
  publishedAt: string | null;
  closedAt: string | null;
  proceedingsEndedAt: string | null;
}

export interface AdminRecipient {
  name: string;
  description: string | null;
  address: string | null;
  websiteUrl: string | null;
}

export interface AdminPetitionVersion {
  id: number;
  version: number;
  title: string;
  summary: string;
  content: string;
  contentHash: string | null;
  pdfHash: string | null;
  hasPdf: boolean;
  publishedAt: string | null;
  recipients: AdminRecipient[];
}

export interface AdminPetition {
  id: number;
  slug: string;
  status: PetitionStatusValue;
  currentVersionId: number | null;
  coverImageUrl: string | null;
  buttons: PetitionButtons;
  publishedAt: string | null;
  closedAt: string | null;
  proceedingsEndedAt: string | null;
  versions: AdminPetitionVersion[];
}

export interface AdminPetitionStats {
  versions: {
    id: number;
    version: number;
    publishedAt: string | null;
    contentHash: string | null;
    statuses: Record<'PENDING' | 'CONFIRMED' | 'WITHDRAWN' | 'EXPIRED', number>;
    confirmedPerDay: { day: string; count: number }[];
  }[];
  asOf: string;
}

export interface VersionPayload {
  title: string;
  summary: string;
  content: string;
  recipients: AdminRecipient[];
}

/** Error code from the petitions API, or null for network/unknown errors. */
export function petitionErrorCode(error: unknown): PetitionErrorCode | string | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  if (error.status === 429) return 'PETITION_RATE_LIMITED';
  return (error.error as { code?: string } | null)?.code ?? null;
}

export function petitionErrorFields(error: unknown): string[] {
  return error instanceof HttpErrorResponse ? ((error.error as { fields?: string[] } | null)?.fields ?? []) : [];
}

@Injectable({ providedIn: 'root' })
export class PetitionsApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly baseUrl = inject(CMS_API_BASE_URL);

  list(): Observable<PetitionList> {
    return this.http.get<PetitionList>(`${this.baseUrl}/petitions`, { params: { pageSize: '50' } });
  }

  detail(slug: string): Observable<PetitionDetailView> {
    return this.http.get<PetitionDetailView>(`${this.baseUrl}/petitions/${encodeURIComponent(slug)}`);
  }

  stats(slug: string): Observable<PetitionStats> {
    return this.http.get<PetitionStats>(`${this.baseUrl}/petitions/${encodeURIComponent(slug)}/stats`);
  }

  sign(slug: string, body: SignPetitionRequest): Observable<PetitionAccepted> {
    return this.http.post<PetitionAccepted>(`${this.baseUrl}/petitions/${encodeURIComponent(slug)}/signatures`, body);
  }

  confirm(token: string): Observable<{ status: string }> {
    return this.http.post<{ status: string }>(`${this.baseUrl}/petitions/signatures/confirm`, { token });
  }

  resend(slug: string, email: string): Observable<PetitionAccepted> {
    return this.http.post<PetitionAccepted>(`${this.baseUrl}/petitions/signatures/resend`, { slug, email });
  }

  requestWithdrawal(slug: string, email: string): Observable<PetitionAccepted> {
    return this.http.post<PetitionAccepted>(`${this.baseUrl}/petitions/signatures/withdraw/request`, { slug, email });
  }

  withdraw(token: string): Observable<{ status: string }> {
    return this.http.post<{ status: string }>(`${this.baseUrl}/petitions/signatures/withdraw`, { token });
  }

  document(slug: string, document: string): Observable<PetitionDocumentView> {
    return this.http.get<PetitionDocumentView>(`${this.baseUrl}/petitions/${encodeURIComponent(slug)}/documents/${encodeURIComponent(document)}`);
  }

  // --- administration -----------------------------------------------------

  adminDocuments(id: number): Observable<AdminPetitionDocument[]> {
    return this.http.get<AdminPetitionDocument[]>(`${this.adminUrl(id)}/documents`, { headers: this.authHeaders() });
  }

  adminCreateDocument(id: number, body: { slug: string; kind: PetitionDocumentKind; title: string; statusLabel?: string }): Observable<AdminPetitionDocument[]> {
    return this.http.post<AdminPetitionDocument[]>(`${this.adminUrl(id)}/documents`, body, { headers: this.authHeaders() });
  }

  adminUpdateDocument(id: number, documentId: number, body: { slug?: string; kind?: PetitionDocumentKind; position?: number; label?: string | null }): Observable<AdminPetitionDocument[]> {
    return this.http.patch<AdminPetitionDocument[]>(`${this.adminUrl(id)}/documents/${documentId}`, body, { headers: this.authHeaders() });
  }

  adminDeleteDocument(id: number, documentId: number): Observable<AdminPetitionDocument[]> {
    return this.http.delete<AdminPetitionDocument[]>(`${this.adminUrl(id)}/documents/${documentId}`, { headers: this.authHeaders() });
  }

  adminCreateDocumentVersion(id: number, documentId: number): Observable<AdminPetitionDocument[]> {
    return this.http.post<AdminPetitionDocument[]>(`${this.adminUrl(id)}/documents/${documentId}/versions`, {}, { headers: this.authHeaders() });
  }

  adminUpdateDocumentVersion(id: number, documentId: number, versionId: number, body: { title: string; statusLabel: string | null; content: string }): Observable<AdminPetitionDocument[]> {
    return this.http.patch<AdminPetitionDocument[]>(`${this.adminUrl(id)}/documents/${documentId}/versions/${versionId}`, body, { headers: this.authHeaders() });
  }

  adminUploadDocumentPdf(id: number, documentId: number, versionId: number, file: File): Observable<AdminPetitionDocument[]> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<AdminPetitionDocument[]>(`${this.adminUrl(id)}/documents/${documentId}/versions/${versionId}/pdf`, form, { headers: this.authHeaders() });
  }

  adminPublishDocument(id: number, documentId: number, versionId: number): Observable<AdminPetitionDocument[]> {
    return this.http.post<AdminPetitionDocument[]>(`${this.adminUrl(id)}/documents/${documentId}/publish`, { versionId }, { headers: this.authHeaders() });
  }

  adminList(): Observable<AdminPetitionSummary[]> {
    return this.http.get<AdminPetitionSummary[]>(this.adminUrl(), { headers: this.authHeaders() });
  }

  adminGet(id: number): Observable<AdminPetition> {
    return this.http.get<AdminPetition>(this.adminUrl(id), { headers: this.authHeaders() });
  }

  adminCreate(slug: string, version: VersionPayload): Observable<AdminPetition> {
    return this.http.post<AdminPetition>(this.adminUrl(), { slug, ...version }, { headers: this.authHeaders() });
  }

  adminUpdate(id: number, body: { slug?: string; proceedingsEndedAt?: string | null; buttons?: PetitionButtons }): Observable<AdminPetition> {
    return this.http.patch<AdminPetition>(this.adminUrl(id), body, { headers: this.authHeaders() });
  }

  adminCreateVersion(id: number): Observable<AdminPetition> {
    return this.http.post<AdminPetition>(`${this.adminUrl(id)}/versions`, {}, { headers: this.authHeaders() });
  }

  adminUpdateVersion(id: number, versionId: number, version: VersionPayload): Observable<AdminPetition> {
    return this.http.patch<AdminPetition>(`${this.adminUrl(id)}/versions/${versionId}`, version, { headers: this.authHeaders() });
  }

  adminUploadPdf(id: number, versionId: number, file: File): Observable<AdminPetition> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<AdminPetition>(`${this.adminUrl(id)}/versions/${versionId}/pdf`, form, { headers: this.authHeaders() });
  }

  adminPublish(id: number, versionId: number): Observable<AdminPetition> {
    return this.http.post<AdminPetition>(`${this.adminUrl(id)}/publish`, { versionId, pdfMatchesContent: true }, { headers: this.authHeaders() });
  }

  adminClose(id: number): Observable<AdminPetition> {
    return this.http.post<AdminPetition>(`${this.adminUrl(id)}/close`, {}, { headers: this.authHeaders() });
  }

  adminArchive(id: number): Observable<AdminPetition> {
    return this.http.post<AdminPetition>(`${this.adminUrl(id)}/archive`, {}, { headers: this.authHeaders() });
  }

  adminStats(id: number): Observable<AdminPetitionStats> {
    return this.http.get<AdminPetitionStats>(`${this.adminUrl(id)}/stats`, { headers: this.authHeaders() });
  }

  adminExport(id: number): Observable<Blob> {
    return this.http.get(`${this.adminUrl(id)}/export`, { headers: this.authHeaders(), responseType: 'blob' });
  }

  private adminUrl(id?: number): string {
    return `${this.baseUrl}/admin/petitions${id === undefined ? '' : `/${id}`}`;
  }

  private authHeaders(): HttpHeaders {
    const token = this.auth.user()?.token;
    return token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : new HttpHeaders();
  }
}
