import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import {
  PetitionMailTemplate,
  PetitionOutboxStatus,
  PetitionTokenPurpose,
  SignatureStatus,
} from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/**
 * Retention rules from docs/petitions/ochrona-danych.md, section 4:
 * - PENDING older than 24 h without a valid or queued link becomes EXPIRED; PENDING/EXPIRED are erased 7 days after submission,
 * - WITHDRAWN is erased at the next run,
 * - CONFIRMED is erased 12 months after the later of closedAt and proceedingsEndedAt
 *   (only once an administrator has entered the end of the proceedings).
 * Every erasure is journaled in PetitionErasure.
 */
@Injectable()
export class PetitionRetentionService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('PetitionRetention');
  private timer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    if (!process.env.DATABASE_URL) return;
    this.timer = setInterval(
      () =>
        void this.run().catch((error: Error) =>
          this.logger.error(`Retention run failed: ${error.name}`),
        ),
      HOUR,
    );
    this.timer.unref();
    setTimeout(() => void this.run().catch(() => undefined), 60_000).unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async run(now = new Date()): Promise<{ expired: number; erased: number }> {
    const expired = await this.prisma.petitionSignature.updateMany({
      where: {
        status: SignatureStatus.PENDING,
        createdAt: { lt: new Date(now.getTime() - DAY) },
        // Not while the person still has a valid link or one is on its way.
        tokens: {
          none: {
            purpose: PetitionTokenPurpose.CONFIRM,
            usedAt: null,
            revokedAt: null,
            expiresAt: { gt: now },
          },
        },
        outbox: {
          none: {
            template: PetitionMailTemplate.CONFIRM_SIGNATURE,
            status: PetitionOutboxStatus.PENDING,
          },
        },
      },
      data: { status: SignatureStatus.EXPIRED },
    });

    const unconfirmed = await this.prisma.petitionSignature.findMany({
      where: {
        status: { in: [SignatureStatus.PENDING, SignatureStatus.EXPIRED] },
        createdAt: { lt: new Date(now.getTime() - 7 * DAY) },
      },
      select: { id: true },
    });
    const withdrawn = await this.prisma.petitionSignature.findMany({
      where: { status: SignatureStatus.WITHDRAWN },
      select: { id: true },
    });
    const confirmed = await this.expiredConfirmed(now);

    const erased =
      (await this.erase(
        unconfirmed.map((s) => s.id),
        'UNCONFIRMED',
      )) +
      (await this.erase(
        withdrawn.map((s) => s.id),
        'WITHDRAWN',
      )) +
      (await this.erase(confirmed, 'RETENTION_ENDED'));

    // FAILED rows hold no payload and show who never got a link; they go away
    // together with the signature.
    await this.prisma.petitionMailOutbox.deleteMany({
      where: {
        status: PetitionOutboxStatus.SENT,
        createdAt: { lt: new Date(now.getTime() - DAY) },
      },
    });

    if (expired.count || erased) {
      this.logger.log(`Retention: ${expired.count} expired, ${erased} erased`);
    }

    return { expired: expired.count, erased };
  }

  private async expiredConfirmed(now: Date): Promise<number[]> {
    const petitions = await this.prisma.petition.findMany({
      where: { closedAt: { not: null }, proceedingsEndedAt: { not: null } },
      select: { id: true, closedAt: true, proceedingsEndedAt: true },
    });

    const due = petitions.filter((petition) => {
      const end = Math.max(
        petition.closedAt!.getTime(),
        petition.proceedingsEndedAt!.getTime(),
      );
      const limit = new Date(end);
      limit.setUTCMonth(limit.getUTCMonth() + 12);
      return limit <= now;
    });
    if (!due.length) return [];

    const signatures = await this.prisma.petitionSignature.findMany({
      where: { version: { petitionId: { in: due.map((p) => p.id) } } },
      select: { id: true },
    });
    return signatures.map((s) => s.id);
  }

  private async erase(ids: number[], reason: string): Promise<number> {
    if (!ids.length) return 0;

    // Consents, tokens and outbox rows cascade with the signature.
    await this.prisma.$transaction([
      this.prisma.petitionErasure.createMany({
        data: ids.map((signatureId) => ({ signatureId, reason })),
      }),
      this.prisma.petitionSignature.deleteMany({ where: { id: { in: ids } } }),
    ]);
    return ids.length;
  }
}
