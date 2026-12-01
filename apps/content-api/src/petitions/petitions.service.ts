import { Injectable } from '@nestjs/common';

import { PetitionStatus, SignatureStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

const PUBLIC_STATUSES = [
  PetitionStatus.ACTIVE,
  PetitionStatus.CLOSED,
  PetitionStatus.ARCHIVED,
];
const MAX_PAGE_SIZE = 50;

/** Mirrors PetitionListItem in packages/contracts (petitions.contracts.ts). */
export interface PetitionListItemView {
  slug: string;
  status: PetitionStatus;
  title: string;
  summary: string;
  version: number;
  publishedAt: string;
  confirmedCount: number;
}

@Injectable()
export class PetitionsService {
  constructor(private readonly prisma: PrismaService) {}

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
        select: {
          slug: true,
          status: true,
          publishedAt: true,
          currentVersion: {
            select: {
              id: true,
              version: true,
              title: true,
              summary: true,
              publishedAt: true,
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

    const items: PetitionListItemView[] = petitions.flatMap((petition) => {
      const version = petition.currentVersion;
      if (!version?.publishedAt) {
        return [];
      }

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
}
