import { HttpStatus, Injectable } from '@nestjs/common';

import {
  PetitionDocumentKind,
  PetitionStatus,
  Prisma,
} from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { PetitionAdminSession } from './petition-admin-access.service';
import { sha256Hex } from './petition-crypto';
import { readPdf, storePdf } from './petition-files';
import { sanitizePetitionHtml } from './petition-html';
import {
  SLUG_PATTERN,
  StrictBody,
  notFound,
  petitionError,
} from './petition-input';

const PUBLIC_STATUSES = [
  PetitionStatus.ACTIVE,
  PetitionStatus.CLOSED,
  PetitionStatus.ARCHIVED,
];

/**
 * Document slugs become URL segments next to the petition's own pages
 * (/dzialania/petycje/:slug/:document), so they must not shadow those routes.
 */
export const RESERVED_DOCUMENT_SLUGS = [
  'podpisz',
  'potwierdz',
  'wycofaj',
  'pdf',
  'stats',
  'signatures',
  'versions',
  'documents',
];

export function documentContentHash(version: {
  title: string;
  statusLabel: string | null;
  content: string;
}): string {
  return sha256Hex(
    JSON.stringify([version.title, version.statusLabel ?? '', version.content]),
  );
}

/**
 * Documents attached to a petition (docs/petitions/decyzje.md): legislative
 * draft, justification, other. Each has its own versions; publishing a new
 * document version never touches the petition version or its signatures.
 */
@Injectable()
export class PetitionDocumentsService {
  constructor(private readonly prisma: PrismaService) {}

  // --- public ----------------------------------------------------------------

  /** Current (latest published) version of every published document of a petition. */
  async publicList(petitionId: number, petitionSlug: string) {
    const documents = await this.prisma.petitionDocument.findMany({
      where: { petitionId, versions: { some: { publishedAt: { not: null } } } },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      include: {
        versions: {
          where: { publishedAt: { not: null } },
          orderBy: { version: 'desc' },
          take: 1,
        },
      },
    });

    return documents.map((document) => {
      const version = document.versions[0];
      return {
        slug: document.slug,
        kind: document.kind,
        title: version.title,
        tabLabel: document.label ?? version.title,
        statusLabel: version.statusLabel,
        version: version.version,
        publishedAt: version.publishedAt!.toISOString(),
        pdfUrl: version.pdfPath
          ? `/api/cms/petitions/${petitionSlug}/documents/${document.slug}/pdf`
          : null,
      };
    });
  }

  async publicDetail(petitionSlug: string, documentSlug: string) {
    const { petition, document } = await this.publicDocument(
      petitionSlug,
      documentSlug,
    );
    const [current, ...previous] = document.versions;

    return {
      slug: document.slug,
      kind: document.kind,
      version: current.version,
      title: current.title,
      tabLabel: document.label ?? current.title,
      statusLabel: current.statusLabel,
      content: current.content,
      contentHash: current.contentHash,
      publishedAt: current.publishedAt!.toISOString(),
      pdfUrl: current.pdfPath
        ? `/api/cms/petitions/${petition.slug}/documents/${document.slug}/pdf`
        : null,
      previousVersions: previous.map((v) => ({
        version: v.version,
        title: v.title,
        statusLabel: v.statusLabel,
        publishedAt: v.publishedAt!.toISOString(),
        pdfUrl: v.pdfPath
          ? `/api/cms/petitions/${petition.slug}/documents/${document.slug}/versions/${v.version}/pdf`
          : null,
      })),
    };
  }

  async publicPdf(
    petitionSlug: string,
    documentSlug: string,
    versionNumber?: number,
  ) {
    const { petition, document } = await this.publicDocument(
      petitionSlug,
      documentSlug,
    );
    const version =
      versionNumber === undefined
        ? document.versions[0]
        : document.versions.find((v) => v.version === versionNumber);
    if (!version?.pdfPath) throw notFound();

    const buffer = await readPdf(version.pdfPath).catch(() => {
      throw notFound();
    });
    return {
      buffer,
      filename: `petycja-${petition.slug}-${document.slug}-wersja-${version.version}.pdf`,
    };
  }

  private async publicDocument(petitionSlug: string, documentSlug: string) {
    const petition = await this.prisma.petition.findFirst({
      where: {
        slug: petitionSlug,
        status: { in: PUBLIC_STATUSES },
        currentVersion: { is: { publishedAt: { not: null } } },
      },
    });
    const document = petition
      ? await this.prisma.petitionDocument.findUnique({
          where: {
            petitionId_slug: { petitionId: petition.id, slug: documentSlug },
          },
          include: {
            versions: {
              where: { publishedAt: { not: null } },
              orderBy: { version: 'desc' },
            },
          },
        })
      : null;
    if (!petition || !document?.versions.length) throw notFound();
    return { petition, document };
  }

  // --- administration ------------------------------------------------------

  async adminList(petitionId: number) {
    const documents = await this.prisma.petitionDocument.findMany({
      where: { petitionId },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      include: { versions: { orderBy: { version: 'desc' } } },
    });

    return documents.map((document) => ({
      ...document,
      versions: document.versions.map(({ pdfPath, ...version }) => ({
        ...version,
        hasPdf: Boolean(pdfPath),
      })),
    }));
  }

  async create(
    petitionId: number,
    raw: unknown,
    session: PetitionAdminSession,
  ) {
    await this.requirePetition(petitionId);
    const body = new StrictBody(raw, ['slug', 'kind', 'title', 'statusLabel']);
    const slug = this.readSlug(body);
    const kind = this.readKind(body);
    const title = body.requiredString('title', 300);
    const statusLabel =
      body.string('statusLabel', { max: 120, optional: true }) ?? null;
    body.done();

    if (
      await this.prisma.petitionDocument.findUnique({
        where: { petitionId_slug: { petitionId, slug } },
      })
    ) {
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_SLUG_TAKEN', ['slug']);
    }

    const last = await this.prisma.petitionDocument.findFirst({
      where: { petitionId },
      orderBy: { position: 'desc' },
    });
    const document = await this.prisma.petitionDocument.create({
      data: {
        petitionId,
        slug,
        kind: kind ?? PetitionDocumentKind.OTHER,
        position: (last?.position ?? 0) + 1,
        versions: { create: { version: 1, title, statusLabel, content: '' } },
      },
    });
    await this.audit(
      session,
      'document.create',
      'PetitionDocument',
      document.id,
    );
    return this.adminList(petitionId);
  }

  async update(
    petitionId: number,
    documentId: number,
    raw: unknown,
    session: PetitionAdminSession,
  ) {
    const document = await this.requireDocument(petitionId, documentId);
    const body = new StrictBody(raw, ['slug', 'kind', 'position', 'label']);
    const label = body.has('label')
      ? (body.string('label', { max: 80, optional: true }) ?? null)
      : undefined;
    const slug = body.has('slug') ? this.readSlug(body) : undefined;
    const kind = this.readKind(body);
    const position = body.has('position') ? this.readPosition(body) : undefined;
    if (
      slug &&
      slug !== document.slug &&
      document.versions.some((v) => v.publishedAt)
    )
      body.fail('slug');
    body.done();

    if (
      slug &&
      slug !== document.slug &&
      (await this.prisma.petitionDocument.findUnique({
        where: { petitionId_slug: { petitionId, slug } },
      }))
    ) {
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_SLUG_TAKEN', ['slug']);
    }

    await this.prisma.petitionDocument.update({
      where: { id: document.id },
      data: {
        ...(slug ? { slug } : {}),
        ...(kind ? { kind } : {}),
        ...(position !== undefined ? { position } : {}),
        ...(label !== undefined ? { label } : {}),
      },
    });
    await this.audit(
      session,
      'document.update',
      'PetitionDocument',
      document.id,
    );
    return this.adminList(petitionId);
  }

  /** Only a never-published document can be deleted; published ones stay on the public record. */
  async remove(
    petitionId: number,
    documentId: number,
    session: PetitionAdminSession,
  ) {
    const document = await this.requireDocument(petitionId, documentId);
    if (document.versions.some((v) => v.publishedAt))
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_VERSION_PUBLISHED');
    await this.prisma.petitionDocument.delete({ where: { id: document.id } });
    await this.audit(
      session,
      'document.delete',
      'PetitionDocument',
      document.id,
    );
    return this.adminList(petitionId);
  }

  async createVersion(
    petitionId: number,
    documentId: number,
    session: PetitionAdminSession,
  ) {
    const document = await this.requireDocument(petitionId, documentId);
    const latest = document.versions[0];
    if (latest && !latest.publishedAt)
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_DRAFT_EXISTS');

    const version = await this.prisma.petitionDocumentVersion.create({
      data: {
        documentId: document.id,
        version: (latest?.version ?? 0) + 1,
        title: latest?.title ?? '',
        statusLabel: latest?.statusLabel ?? null,
        content: latest?.content ?? '',
      },
    });
    await this.audit(
      session,
      'document.version.create',
      'PetitionDocumentVersion',
      version.id,
    );
    return this.adminList(petitionId);
  }

  async updateVersion(
    petitionId: number,
    documentId: number,
    versionId: number,
    raw: unknown,
    session: PetitionAdminSession,
  ) {
    const version = await this.requireDraftVersion(
      petitionId,
      documentId,
      versionId,
    );
    const body = new StrictBody(raw, ['title', 'statusLabel', 'content']);
    const title = body.string('title', { max: 300, optional: true }) ?? '';
    const statusLabel =
      body.string('statusLabel', { max: 120, optional: true }) ?? null;
    const content = sanitizePetitionHtml(
      body.string('content', { max: 500_000, optional: true }) ?? '',
    );
    body.done();

    await this.prisma.petitionDocumentVersion.update({
      where: { id: version.id },
      data: { title, statusLabel, content },
    });
    await this.audit(
      session,
      'document.version.update',
      'PetitionDocumentVersion',
      version.id,
    );
    return this.adminList(petitionId);
  }

  async uploadPdf(
    petitionId: number,
    documentId: number,
    versionId: number,
    file: { buffer: Buffer } | undefined,
    session: PetitionAdminSession,
  ) {
    const version = await this.requireDraftVersion(
      petitionId,
      documentId,
      versionId,
    );
    if (!file?.buffer)
      throw petitionError(HttpStatus.BAD_REQUEST, 'PETITION_PDF_INVALID');

    const { pdfPath, pdfHash } = await storePdf(file.buffer);
    await this.prisma.petitionDocumentVersion.update({
      where: { id: version.id },
      data: { pdfPath, pdfHash },
    });
    await this.audit(
      session,
      'document.version.pdf',
      'PetitionDocumentVersion',
      version.id,
      { pdfHash },
    );
    return this.adminList(petitionId);
  }

  /** Freezes the draft version; it becomes the document's current public version. */
  async publish(
    petitionId: number,
    documentId: number,
    raw: unknown,
    session: PetitionAdminSession,
  ) {
    const body = new StrictBody(raw, ['versionId']);
    const versionId = body.int('versionId');
    body.done();

    const version = await this.requireDraftVersion(
      petitionId,
      documentId,
      versionId!,
    );
    const missing = [
      ...(!version.title.trim() ? ['title'] : []),
      ...(!version.content.trim() ? ['content'] : []),
      ...(!version.pdfPath ? ['pdf'] : []),
    ];
    if (missing.length)
      throw petitionError(
        HttpStatus.BAD_REQUEST,
        'PETITION_VALIDATION',
        missing,
      );

    const contentHash = documentContentHash(version);
    await this.prisma.petitionDocumentVersion.update({
      where: { id: version.id },
      data: { contentHash, publishedAt: new Date() },
    });
    await this.audit(
      session,
      'document.publish',
      'PetitionDocumentVersion',
      version.id,
      { contentHash, pdfHash: version.pdfHash },
    );
    return this.adminList(petitionId);
  }

  private readSlug(body: StrictBody): string {
    const slug = body.requiredString('slug', 80, 1, SLUG_PATTERN);
    if (RESERVED_DOCUMENT_SLUGS.includes(slug)) body.fail('slug');
    return slug;
  }

  private readKind(body: StrictBody): PetitionDocumentKind | undefined {
    const kind = body.string('kind', { max: 40, optional: true });
    if (kind && !(kind in PetitionDocumentKind)) {
      body.fail('kind');
      return undefined;
    }
    return kind as PetitionDocumentKind | undefined;
  }

  private readPosition(body: StrictBody): number | undefined {
    return body.int('position');
  }

  private async requirePetition(id: number) {
    const petition = Number.isInteger(id)
      ? await this.prisma.petition.findUnique({ where: { id } })
      : null;
    if (!petition) throw notFound();
    return petition;
  }

  private async requireDocument(petitionId: number, documentId: number) {
    const document = await this.prisma.petitionDocument.findFirst({
      where: { id: documentId, petitionId },
      include: { versions: { orderBy: { version: 'desc' } } },
    });
    if (!document) throw notFound();
    return document;
  }

  private async requireDraftVersion(
    petitionId: number,
    documentId: number,
    versionId: number,
  ) {
    const document = await this.requireDocument(petitionId, documentId);
    const version = document.versions.find((v) => v.id === versionId);
    if (!version) throw notFound();
    if (version.publishedAt)
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_VERSION_PUBLISHED');
    return version;
  }

  private audit(
    session: PetitionAdminSession,
    action: string,
    entityType: string,
    entityId: number,
    metadata?: Prisma.InputJsonValue,
  ) {
    return this.prisma.petitionAudit.create({
      data: {
        actorId: session.sub ?? null,
        action,
        entityType,
        entityId,
        ...(metadata ? { metadata } : {}),
      },
    });
  }
}
