import { HttpStatus, Injectable } from '@nestjs/common';

import { PetitionStatus, Prisma, SignatureStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { PetitionAdminSession } from './petition-admin-access.service';
import { decrypt, sha256Hex } from './petition-crypto';
import { storePdf } from './petition-files';
import { readButtons, storedButtons } from './petition-buttons';
import { sanitizePetitionHtml } from './petition-html';
import {
  SLUG_PATTERN,
  StrictBody,
  notFound,
  petitionError,
} from './petition-input';

/** Lets Excel detect UTF-8 in CSV exports. */
const BOM = '\uFEFF';

/** Groups smaller than this are merged into "Pozostałe" in geographic reports. */
export const SMALL_GROUP_THRESHOLD = 5;

interface RecipientInput {
  name: string;
  description: string | null;
  address: string | null;
  websiteUrl: string | null;
}

interface VersionInput {
  title: string;
  summary: string;
  content: string;
  recipients: RecipientInput[];
}

/**
 * Deterministic serialization of what a published version freezes: title,
 * summary, content and recipients (in order). The PDF has its own hash.
 */
export function versionContentHash(version: VersionInput): string {
  return sha256Hex(
    JSON.stringify([
      version.title,
      version.summary,
      version.content,
      version.recipients.map((r) => [
        r.name,
        r.description ?? '',
        r.address ?? '',
        r.websiteUrl ?? '',
      ]),
    ]),
  );
}

/** Prevents spreadsheet formula injection in CSV exports. */
export function csvCell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

@Injectable()
export class PetitionsAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const petitions = await this.prisma.petition.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        currentVersion: { select: { id: true, version: true, title: true } },
        versions: {
          select: { id: true, version: true, title: true, publishedAt: true },
          orderBy: { version: 'desc' },
        },
      },
    });

    const counts = await this.prisma.petitionSignature.groupBy({
      by: ['petitionVersionId'],
      where: { status: SignatureStatus.CONFIRMED },
      _count: { _all: true },
    });
    const confirmedByVersion = new Map(
      counts.map((c) => [c.petitionVersionId, c._count._all]),
    );

    return petitions.map((petition) => ({
      id: petition.id,
      slug: petition.slug,
      status: petition.status,
      title:
        petition.currentVersion?.title ??
        petition.versions[0]?.title ??
        petition.slug,
      currentVersion: petition.currentVersion?.version ?? null,
      confirmedCount: petition.currentVersion
        ? (confirmedByVersion.get(petition.currentVersion.id) ?? 0)
        : 0,
      publishedAt: petition.publishedAt,
      closedAt: petition.closedAt,
      proceedingsEndedAt: petition.proceedingsEndedAt,
      updatedAt: petition.updatedAt,
    }));
  }

  async get(id: number) {
    const petition = await this.prisma.petition.findUnique({
      where: { id },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          include: { recipients: { orderBy: { position: 'asc' } } },
        },
      },
    });
    if (!petition) throw notFound();

    return {
      ...petition,
      buttons: storedButtons(petition.buttons),
      versions: petition.versions.map(({ pdfPath, ...version }) => ({
        ...version,
        hasPdf: Boolean(pdfPath),
      })),
    };
  }

  async create(raw: unknown, session: PetitionAdminSession) {
    const body = new StrictBody(raw, [
      'slug',
      'title',
      'summary',
      'content',
      'recipients',
    ]);
    const slug = body.requiredString('slug', 160, 1, SLUG_PATTERN);
    const version = this.readVersion(body);
    body.done();

    const existing = await this.prisma.petition.findUnique({ where: { slug } });
    if (existing)
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_SLUG_TAKEN', ['slug']);

    const petition = await this.prisma.petition.create({
      data: {
        slug,
        versions: {
          create: {
            version: 1,
            ...this.versionData(version),
            recipients: { create: this.recipientsData(version) },
          },
        },
      },
    });
    await this.audit(session, 'petition.create', 'Petition', petition.id);
    return this.get(petition.id);
  }

  async update(id: number, raw: unknown, session: PetitionAdminSession) {
    const petition = await this.requirePetition(id);
    const body = new StrictBody(raw, [
      'slug',
      'coverImageUrl',
      'proceedingsEndedAt',
      'buttons',
    ]);
    const buttons = body.has('buttons')
      ? readButtons(body.raw('buttons'))
      : undefined;
    if (buttons === null) body.fail('buttons');
    const slug = body.string('slug', {
      max: 160,
      optional: true,
      pattern: SLUG_PATTERN,
    });
    const coverImageUrl = body.string('coverImageUrl', {
      max: 500,
      optional: true,
    });
    const proceedingsEndedAt = body.date('proceedingsEndedAt');
    if (
      slug &&
      slug !== petition.slug &&
      petition.status !== PetitionStatus.DRAFT
    )
      body.fail('slug');
    body.done();

    await this.prisma.petition.update({
      where: { id },
      data: {
        ...(slug ? { slug } : {}),
        ...(body.has('coverImageUrl')
          ? { coverImageUrl: coverImageUrl ?? null }
          : {}),
        ...(proceedingsEndedAt !== undefined ? { proceedingsEndedAt } : {}),
        ...(buttons
          ? { buttons: buttons as unknown as Prisma.InputJsonValue }
          : {}),
      },
    });
    await this.audit(session, 'petition.update', 'Petition', id, {
      fields: ['slug', 'coverImageUrl', 'proceedingsEndedAt', 'buttons'].filter(
        (f) => body.has(f),
      ),
    });
    return this.get(id);
  }

  /** New draft version, prefilled from the latest one. */
  async createVersion(id: number, session: PetitionAdminSession) {
    await this.requirePetition(id);
    const latest = await this.prisma.petitionVersion.findFirst({
      where: { petitionId: id },
      orderBy: { version: 'desc' },
      include: { recipients: { orderBy: { position: 'asc' } } },
    });
    if (latest && !latest.publishedAt)
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_DRAFT_EXISTS');

    const version = await this.prisma.petitionVersion.create({
      data: {
        petitionId: id,
        version: (latest?.version ?? 0) + 1,
        title: latest?.title ?? '',
        summary: latest?.summary ?? '',
        content: latest?.content ?? '',
        recipients: {
          create: (latest?.recipients ?? []).map(
            ({ position, name, description, address, websiteUrl }) => ({
              position,
              name,
              description,
              address,
              websiteUrl,
            }),
          ),
        },
      },
    });
    await this.audit(session, 'version.create', 'PetitionVersion', version.id);
    return this.get(id);
  }

  async updateVersion(
    id: number,
    versionId: number,
    raw: unknown,
    session: PetitionAdminSession,
  ) {
    const version = await this.requireDraftVersion(id, versionId);
    const body = new StrictBody(raw, [
      'title',
      'summary',
      'content',
      'recipients',
    ]);
    const input = this.readVersion(body);
    body.done();

    await this.prisma.$transaction([
      this.prisma.petitionRecipient.deleteMany({
        where: { petitionVersionId: version.id },
      }),
      this.prisma.petitionVersion.update({
        where: { id: version.id },
        data: {
          ...this.versionData(input),
          recipients: { create: this.recipientsData(input) },
        },
      }),
    ]);
    await this.audit(session, 'version.update', 'PetitionVersion', version.id);
    return this.get(id);
  }

  async uploadPdf(
    id: number,
    versionId: number,
    file: { buffer: Buffer } | undefined,
    session: PetitionAdminSession,
  ) {
    const version = await this.requireDraftVersion(id, versionId);
    if (!file?.buffer)
      throw petitionError(HttpStatus.BAD_REQUEST, 'PETITION_PDF_INVALID');

    // TODO(petitions): malware scan with ClamAV before storing (docs/petitions/decyzje.md).
    const { pdfPath, pdfHash } = await storePdf(file.buffer);
    await this.prisma.petitionVersion.update({
      where: { id: version.id },
      data: { pdfPath, pdfHash },
    });
    await this.audit(session, 'version.pdf', 'PetitionVersion', version.id, {
      pdfHash,
    });
    return this.get(id);
  }

  /** Freezes the version and makes it the current one, in one transaction. */
  async publish(id: number, raw: unknown, session: PetitionAdminSession) {
    const body = new StrictBody(raw, ['versionId', 'pdfMatchesContent']);
    const versionId = body.int('versionId');
    body.mustBeTrue('pdfMatchesContent');
    body.done();

    const petition = await this.requirePetition(id);
    if (
      petition.status !== PetitionStatus.DRAFT &&
      petition.status !== PetitionStatus.ACTIVE
    ) {
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_CLOSED');
    }

    const version = await this.requireDraftVersion(id, versionId!);
    const recipients = await this.prisma.petitionRecipient.findMany({
      where: { petitionVersionId: version.id },
      orderBy: { position: 'asc' },
    });
    const missing = [
      ...(!version.title.trim() ? ['title'] : []),
      ...(!version.summary.trim() ? ['summary'] : []),
      ...(!version.content.trim() ? ['content'] : []),
      ...(!recipients.length ? ['recipients'] : []),
      ...(!version.pdfPath ? ['pdf'] : []),
    ];
    if (missing.length)
      throw petitionError(
        HttpStatus.BAD_REQUEST,
        'PETITION_VALIDATION',
        missing,
      );

    const now = new Date();
    const contentHash = versionContentHash({ ...version, recipients });
    await this.prisma.$transaction([
      this.prisma.petitionVersion.update({
        where: { id: version.id },
        data: { contentHash, publishedAt: now },
      }),
      this.prisma.petition.update({
        where: { id },
        data: {
          currentVersionId: version.id,
          status: PetitionStatus.ACTIVE,
          publishedAt: petition.publishedAt ?? now,
        },
      }),
    ]);
    await this.audit(
      session,
      'petition.publish',
      'PetitionVersion',
      version.id,
      { contentHash, pdfHash: version.pdfHash },
    );
    return this.get(id);
  }

  async close(id: number, session: PetitionAdminSession) {
    const petition = await this.requirePetition(id);
    if (petition.status !== PetitionStatus.ACTIVE)
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_NOT_ACTIVE');
    await this.prisma.petition.update({
      where: { id },
      data: { status: PetitionStatus.CLOSED, closedAt: new Date() },
    });
    await this.audit(session, 'petition.close', 'Petition', id);
    return this.get(id);
  }

  async archive(id: number, session: PetitionAdminSession) {
    const petition = await this.requirePetition(id);
    if (petition.status !== PetitionStatus.CLOSED)
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_NOT_CLOSED');
    await this.prisma.petition.update({
      where: { id },
      data: { status: PetitionStatus.ARCHIVED },
    });
    await this.audit(session, 'petition.archive', 'Petition', id);
    return this.get(id);
  }

  /** Aggregates only: counts per version, status and day. */
  async stats(id: number) {
    await this.requirePetition(id);
    const versions = await this.prisma.petitionVersion.findMany({
      where: { petitionId: id },
      orderBy: { version: 'asc' },
      select: { id: true, version: true, publishedAt: true, contentHash: true },
    });
    const ids = versions.map((v) => v.id);
    const byStatus = await this.prisma.petitionSignature.groupBy({
      by: ['petitionVersionId', 'status'],
      where: { petitionVersionId: { in: ids } },
      _count: { _all: true },
    });
    const confirmed = await this.prisma.petitionSignature.findMany({
      where: {
        petitionVersionId: { in: ids },
        status: SignatureStatus.CONFIRMED,
      },
      select: { petitionVersionId: true, confirmedAt: true },
    });

    return {
      versions: versions.map((version) => {
        const statuses = Object.fromEntries(
          Object.values(SignatureStatus).map((status) => [
            status,
            byStatus.find(
              (row) =>
                row.petitionVersionId === version.id && row.status === status,
            )?._count._all ?? 0,
          ]),
        );
        const perDay = new Map<string, number>();
        for (const row of confirmed.filter(
          (c) => c.petitionVersionId === version.id && c.confirmedAt,
        )) {
          const day = row.confirmedAt!.toISOString().slice(0, 10);
          perDay.set(day, (perDay.get(day) ?? 0) + 1);
        }
        return {
          ...version,
          statuses,
          confirmedPerDay: [...perDay]
            .sort()
            .map(([day, count]) => ({ day, count })),
        };
      }),
      asOf: new Date().toISOString(),
    };
  }

  /** Personal data: only for administrators on the closed list. */
  async signatures(
    id: number,
    page: number,
    pageSize: number,
    status: string | undefined,
    versionId: number | undefined,
    session: PetitionAdminSession,
  ) {
    await this.requirePetition(id);
    const safeSize = Math.min(
      Math.max(Number.isInteger(pageSize) ? pageSize : 50, 1),
      200,
    );
    const safePage = Number.isInteger(page) && page > 0 ? page : 1;
    const where: Prisma.PetitionSignatureWhereInput = {
      version: { petitionId: id },
      ...(versionId ? { petitionVersionId: versionId } : {}),
      ...(status && status in SignatureStatus
        ? { status: status as SignatureStatus }
        : {}),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.petitionSignature.count({ where }),
      this.prisma.petitionSignature.findMany({
        where,
        orderBy: { id: 'desc' },
        skip: (safePage - 1) * safeSize,
        take: safeSize,
        include: { version: { select: { version: true } }, consents: true },
      }),
    ]);
    await this.audit(session, 'signatures.view', 'Petition', id, {
      page: safePage,
      count: rows.length,
    });

    return {
      total,
      page: safePage,
      pageSize: safeSize,
      items: rows.map((row) => ({
        id: row.id,
        version: row.version.version,
        firstName: row.firstName,
        lastName: row.lastName,
        email: this.safeDecrypt(row.emailEncrypted),
        city: row.city,
        countryCode: row.countryCode,
        status: row.status,
        createdAt: row.createdAt,
        confirmedAt: row.confirmedAt,
        withdrawnAt: row.withdrawnAt,
        updatesConsent: row.consents.some(
          (c) => c.type === 'UPDATES' && !c.revokedAt,
        ),
      })),
    };
  }

  /** Aggregate CSV report for recipients; no personal data, small geographic groups merged. */
  async exportCsv(
    id: number,
    session: PetitionAdminSession,
  ): Promise<{ filename: string; csv: string }> {
    const petition = await this.prisma.petition.findUnique({
      where: { id },
      include: { versions: { orderBy: { version: 'asc' } } },
    });
    if (!petition) throw notFound();

    const lines: string[][] = [
      ['Sekcja', 'Wersja', 'Klucz', 'Wartość'].map(csvCell),
    ];
    const push = (...cells: (string | number | null)[]) =>
      lines.push(cells.map(csvCell));
    push('Petycja', null, 'slug', petition.slug);
    push('Petycja', null, 'raport z dnia (UTC)', new Date().toISOString());
    push(
      'Petycja',
      null,
      'metoda weryfikacji',
      'potwierdzenie adresu e-mail (nie jest weryfikacją tożsamości)',
    );
    push(
      'Petycja',
      null,
      'ograniczenia',
      `deklaracje różnych wersji nie są sumowane; grupy geograficzne poniżej ${SMALL_GROUP_THRESHOLD} osób połączone w „Pozostałe”`,
    );

    for (const version of petition.versions.filter((v) => v.publishedAt)) {
      const where = { petitionVersionId: version.id };
      const confirmed = await this.prisma.petitionSignature.findMany({
        where: { ...where, status: SignatureStatus.CONFIRMED },
        select: { confirmedAt: true, city: true, countryCode: true },
      });
      const withdrawn = await this.prisma.petitionSignature.count({
        where: { ...where, status: SignatureStatus.WITHDRAWN },
      });
      const dates = confirmed
        .map((c) => c.confirmedAt!.getTime())
        .sort((a, b) => a - b);

      push('Wersja', version.version, 'tytuł', version.title);
      push(
        'Wersja',
        version.version,
        'skrót treści (SHA-256)',
        version.contentHash,
      );
      push('Wersja', version.version, 'skrót PDF (SHA-256)', version.pdfHash);
      push(
        'Wersja',
        version.version,
        'opublikowano (UTC)',
        version.publishedAt!.toISOString(),
      );
      push(
        'Wersja',
        version.version,
        'okres od',
        dates.length ? new Date(dates[0]).toISOString() : null,
      );
      push(
        'Wersja',
        version.version,
        'okres do',
        dates.length ? new Date(dates[dates.length - 1]).toISOString() : null,
      );
      push('Wersja', version.version, 'potwierdzone', confirmed.length);
      push(
        'Wersja',
        version.version,
        'wycofane (oczekujące na usunięcie)',
        withdrawn,
      );

      for (const [label, values] of [
        ['kraj', confirmed.map((c) => c.countryCode ?? 'nie podano')],
        [
          'miejscowość',
          confirmed.map((c) =>
            c.city ? c.city.toLocaleLowerCase('pl') : 'nie podano',
          ),
        ],
      ] as const) {
        for (const [group, count] of groupSmall(values))
          push(`Rozkład: ${label}`, version.version, group, count);
      }
    }

    await this.audit(session, 'petition.export', 'Petition', id, {
      format: 'csv',
    });
    return {
      filename: `petycja-${petition.slug}-raport.csv`,
      csv: `${BOM}${lines.map((l) => l.join(';')).join('\r\n')}\r\n`,
    };
  }

  private readVersion(body: StrictBody): VersionInput {
    const title = body.string('title', { max: 300, optional: true }) ?? '';
    const summary = body.string('summary', { max: 2000, optional: true }) ?? '';
    const content = sanitizePetitionHtml(
      body.string('content', { max: 500_000, optional: true }) ?? '',
    );
    const recipients = body
      .array('recipients')
      .flatMap((raw, index): RecipientInput[] => {
        if (!raw || typeof raw !== 'object') {
          body.fail(`recipients.${index}`);
          return [];
        }
        const r = raw as Record<string, unknown>;
        const text = (key: string, max: number) => {
          const value = r[key];
          if (value === undefined || value === null || value === '')
            return null;
          if (typeof value !== 'string' || value.trim().length > max) {
            body.fail(`recipients.${index}.${key}`);
            return null;
          }
          return value.trim() || null;
        };
        const name = text('name', 300);
        if (!name) body.fail(`recipients.${index}.name`);
        const websiteUrl = text('websiteUrl', 500);
        if (websiteUrl && !/^https?:\/\//.test(websiteUrl))
          body.fail(`recipients.${index}.websiteUrl`);
        return [
          {
            name: name ?? '',
            description: text('description', 2000),
            address: text('address', 500),
            websiteUrl,
          },
        ];
      });
    return { title, summary, content, recipients };
  }

  private versionData(version: VersionInput) {
    return {
      title: version.title,
      summary: version.summary,
      content: version.content,
    };
  }

  private recipientsData(version: VersionInput) {
    return version.recipients.map((recipient, position) => ({
      ...recipient,
      position,
    }));
  }

  private async requirePetition(id: number) {
    const petition = Number.isInteger(id)
      ? await this.prisma.petition.findUnique({ where: { id } })
      : null;
    if (!petition) throw notFound();
    return petition;
  }

  private async requireDraftVersion(id: number, versionId: number) {
    const version = Number.isInteger(versionId)
      ? await this.prisma.petitionVersion.findFirst({
          where: { id: versionId, petitionId: id },
        })
      : null;
    if (!version) throw notFound();
    // Published versions are frozen: a correction is a new version.
    if (version.publishedAt)
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_VERSION_PUBLISHED');
    return version;
  }

  private safeDecrypt(value: string): string | null {
    try {
      return decrypt(value);
    } catch {
      return null;
    }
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

function groupSmall(values: string[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);

  let other = 0;
  const groups: [string, number][] = [];
  for (const [group, count] of [...counts].sort((a, b) => b[1] - a[1])) {
    if (count < SMALL_GROUP_THRESHOLD) other += count;
    else groups.push([group, count]);
  }
  if (other) groups.push(['Pozostałe', other]);
  return groups;
}
