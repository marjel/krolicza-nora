import { Injectable } from '@nestjs/common';

import {
  PetitionMailTemplate,
  PetitionOutboxStatus,
  PetitionStatus,
  PetitionTokenPurpose,
  SignatureStatus,
} from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { decrypt } from './petition-crypto';
import { PetitionSignaturesService } from './petition-signatures.service';

export interface ReissueResult {
  /** New link queued (or, without `apply`, would be queued). */
  reissued: number;
  /** Erased, or never existed. */
  missing: number;
  /** Already confirmed or withdrawn. */
  settled: number;
  /** A newer link has been sent or is queued. */
  alreadyServed: number;
  /** The petition is closed or has a newer version. */
  petitionInactive: number;
}

/**
 * One-off repairs after a mail outage, run by src/scripts/petition-links.ts.
 * Without `apply` nothing is changed.
 */
@Injectable()
export class PetitionRecoveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly signatures: PetitionSignaturesService,
  ) {}

  /** Queues new confirmation links for people whose message was abandoned. */
  async reissueLinks(ids: number[], apply: boolean): Promise<ReissueResult> {
    const result: ReissueResult = {
      reissued: 0,
      missing: 0,
      settled: 0,
      alreadyServed: 0,
      petitionInactive: 0,
    };

    for (const id of new Set(ids)) {
      result[await this.reissueOne(id, apply)] += 1;
    }
    return result;
  }

  /**
   * People who confirmed with a valid link after their signature had been
   * marked EXPIRED were told it was registered, but it was not counted.
   */
  async restoreLateConfirmations(apply: boolean): Promise<number> {
    const signatures = await this.prisma.petitionSignature.findMany({
      where: {
        status: SignatureStatus.EXPIRED,
        tokens: {
          some: {
            purpose: PetitionTokenPurpose.CONFIRM,
            usedAt: { not: null },
          },
        },
      },
      select: {
        id: true,
        tokens: {
          where: {
            purpose: PetitionTokenPurpose.CONFIRM,
            usedAt: { not: null },
          },
          orderBy: { usedAt: 'desc' },
          take: 1,
        },
      },
    });
    if (!apply) return signatures.length;

    let restored = 0;
    for (const { id, tokens } of signatures) {
      const { count } = await this.prisma.petitionSignature.updateMany({
        where: { id, status: SignatureStatus.EXPIRED },
        data: {
          status: SignatureStatus.CONFIRMED,
          confirmedAt: tokens[0].usedAt,
        },
      });
      restored += count;
    }
    return restored;
  }

  private reissueOne(id: number, apply: boolean): Promise<keyof ReissueResult> {
    return this.prisma.$transaction(async (tx) => {
      const signature = await tx.petitionSignature.findUnique({
        where: { id },
        include: {
          version: { include: { currentOf: true } },
          outbox: {
            where: { template: PetitionMailTemplate.CONFIRM_SIGNATURE },
            orderBy: { id: 'desc' },
            take: 1,
          },
        },
      });

      if (!signature) return 'missing';
      if (
        signature.status !== SignatureStatus.PENDING &&
        signature.status !== SignatureStatus.EXPIRED
      )
        return 'settled';

      const latest = signature.outbox[0];
      if (latest && latest.status !== PetitionOutboxStatus.FAILED)
        return 'alreadyServed';

      const { version } = signature;
      const petition = version.currentOf;
      if (petition?.status !== PetitionStatus.ACTIVE) return 'petitionInactive';

      if (apply) {
        // createdAt stays: a new link must not extend the 7-day retention.
        await tx.petitionSignature.update({
          where: { id },
          data: { status: SignatureStatus.PENDING },
        });
        await this.signatures.issueToken(
          tx,
          id,
          PetitionTokenPurpose.CONFIRM,
          PetitionMailTemplate.CONFIRM_SIGNATURE,
          {
            email: decrypt(signature.emailEncrypted),
            slug: petition.slug,
            title: version.title,
            version: version.version,
          },
        );
      }
      return 'reissued';
    });
  }
}
