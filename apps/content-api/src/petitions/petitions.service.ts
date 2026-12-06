import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

import { PetitionStatus, SignatureStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { storedButtons } from './petition-buttons';
import { PetitionDocumentsService } from './petition-documents.service';
import { readPdf } from './petition-files';
import { notFound } from './petition-input';
import {
  ADULT_DECLARATION,
  CURRENT_NOTICES,
  PRIVACY_NOTICE_VERSION,
  SUPPORT_DECLARATION,
} from './petition-notices';
import { petitionSecretsConfigured } from './petition-crypto';

const PUBLIC_STATUSES = [
  PetitionStatus.ACTIVE,
  PetitionStatus.CLOSED,
  PetitionStatus.ARCHIVED,
];
const MAX_PAGE_SIZE = 50;

/** Public read side. Shapes mirror packages/contracts/src/petitions.contracts.ts; no personal data. */
@Injectable()
export class PetitionsService implements OnModuleInit {
  private readonly logger = new Logger('Petitions');

  constructor(
    private readonly prisma: PrismaService,
    private readonly documents: PetitionDocumentsService,
  ) {}

  /** Writes the current notice texts to the versioned register. */
  async onModuleInit(): Promise<void> {
    if (!petitionSecretsConfigured()) {
      this.logger.error(
        'PETITIONS_DATA_KEY and PETITIONS_EMAIL_HMAC_KEY must be set (openssl rand -hex 32); signing petitions is unavailable until then',
      );
    }
    if (!process.env.DATABASE_URL) return;

    for (const notice of Object.values(CURRENT_NOTICES)) {
      const existing = await this.prisma.petitionConsentNotice.findUnique({
        where: { kind_version: { kind: notice.kind, version: notice.version } },
      });
      if (!existing) {
        await this.prisma.petitionConsentNotice.create({
          data: { ...notice, publishedAt: new Date() },
        });
      } else if (existing.textHash !== notice.textHash) {
        // Texts must never change under an existing version number.
        this.logger.error(
          `Notice ${notice.kind} ${notice.version} differs from the register; bump PRIVACY_NOTICE_VERSION`,
        );
      }
    }
  }

  async listPublic(page = 1, pageSize = 20) {
    const safePage = Number.isInteger(page) && page > 0 ? page : 1;
    const safeSize =
      Number.isInteger(pageSize) && pageSize > 0
        ? Math.min(pageSize, MAX_PAGE_SIZE)
        : 20;
    const where = {
      status: { in: PUBLIC_STATUSES },
      currentVersion: { is: { publishedAt: { not: null } } },
    };

    const [total, petitions] = await this.prisma.$transaction([
      this.prisma.petition.count({ where }),
      this.prisma.petition.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
        skip: (safePage - 1) * safeSize,
        take: safeSize,
        include: {
          currentVersion: {
            include: {
              _count: {
                select: {
                  signatures: { where: { status: SignatureStatus.CONFIRMED } },
                },
              },
            },
          },
        },
      }),
    ]);

    const items = petitions.flatMap((petition) => {
      const version = petition.currentVersion;
      if (!version?.publishedAt) return [];
      return [
        {
          slug: petition.slug,
          status: petition.status,
          title: version.title,
          summary: version.summary,
          version: version.version,
          publishedAt: (
            petition.publishedAt ?? version.publishedAt
          ).toISOString(),
          confirmedCount: version._count.signatures,
        },
      ];
    });

    return { items, page: safePage, pageSize: safeSize, total };
  }

  async detail(slug: string) {
    const petition = await this.publicPetition(slug);
    const version = petition.currentVersion!;
    const recipients = await this.prisma.petitionRecipient.findMany({
      where: { petitionVersionId: version.id },
      orderBy: { position: 'asc' },
    });
    const history = await this.prisma.petitionVersion.findMany({
      where: {
        petitionId: petition.id,
        publishedAt: { not: null },
        NOT: { id: version.id },
      },
      orderBy: { version: 'desc' },
      select: { version: true, title: true, publishedAt: true, pdfPath: true },
    });

    return {
      slug: petition.slug,
      status: petition.status,
      versionId: version.id,
      version: version.version,
      title: version.title,
      summary: version.summary,
      content: version.content,
      contentHash: version.contentHash,
      coverImageUrl: petition.coverImageUrl,
      buttons: storedButtons(petition.buttons),
      recipients: recipients.map(
        ({ name, description, address, websiteUrl }) => ({
          name,
          description,
          address,
          websiteUrl,
        }),
      ),
      pdfUrl: version.pdfPath
        ? `/api/cms/petitions/${petition.slug}/pdf`
        : null,
      previousVersions: history.map((v) => ({
        version: v.version,
        title: v.title,
        publishedAt: v.publishedAt!.toISOString(),
        pdfUrl: v.pdfPath
          ? `/api/cms/petitions/${petition.slug}/versions/${v.version}/pdf`
          : null,
      })),
      publishedAt: (petition.publishedAt ?? version.publishedAt!).toISOString(),
      closedAt: petition.closedAt?.toISOString() ?? null,
      confirmedCount: await this.confirmedCount(version.id),
      privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
      documents: await this.documents.publicList(petition.id, petition.slug),
      notices: {
        privacyNotice: CURRENT_NOTICES.PRIVACY_NOTICE.text,
        supportDeclaration: SUPPORT_DECLARATION.replace(
          '{title}',
          version.title,
        ).replace('{version}', String(version.version)),
        processingConsent: CURRENT_NOTICES.PROCESSING_CONSENT.text,
        adultDeclaration: ADULT_DECLARATION,
        updatesConsent: CURRENT_NOTICES.UPDATES_CONSENT.text,
      },
    };
  }

  async stats(slug: string) {
    const petition = await this.publicPetition(slug);
    const versionId = petition.currentVersion!.id;
    return {
      versionId,
      confirmedCount: await this.confirmedCount(versionId),
      asOf: new Date().toISOString(),
    };
  }

  async pdf(slug: string, versionNumber?: number) {
    const petition = await this.publicPetition(slug);
    const version =
      versionNumber === undefined
        ? petition.currentVersion
        : await this.prisma.petitionVersion.findFirst({
            where: {
              petitionId: petition.id,
              version: versionNumber,
              publishedAt: { not: null },
            },
          });
    if (!version?.pdfPath) throw notFound();

    const buffer = await readPdf(version.pdfPath).catch(() => {
      throw notFound();
    });
    return {
      buffer,
      filename: `petycja-${petition.slug}-wersja-${version.version}.pdf`,
    };
  }

  private confirmedCount(versionId: number) {
    return this.prisma.petitionSignature.count({
      where: {
        petitionVersionId: versionId,
        status: SignatureStatus.CONFIRMED,
      },
    });
  }

  private async publicPetition(slug: string) {
    const petition = await this.prisma.petition.findFirst({
      where: { slug, status: { in: PUBLIC_STATUSES } },
      include: { currentVersion: true },
    });
    // Drafts and unpublished versions answer 404.
    if (!petition?.currentVersion?.publishedAt) throw notFound();
    return petition;
  }
}
