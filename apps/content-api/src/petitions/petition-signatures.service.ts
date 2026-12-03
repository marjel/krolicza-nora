import { HttpStatus, Injectable } from '@nestjs/common';

import {
  PetitionConsentType,
  PetitionMailTemplate,
  PetitionOutboxStatus,
  PetitionStatus,
  PetitionTokenPurpose,
  Prisma,
  SignatureStatus,
} from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import {
  PETITION_TOKEN_TTL_MS,
  emailKey,
  encrypt,
  generateToken,
  hashToken,
  normalizeEmail,
  petitionSecretsConfigured,
} from './petition-crypto';
import {
  COUNTRY_PATTERN,
  EMAIL_PATTERN,
  SLUG_PATTERN,
  StrictBody,
  petitionError,
} from './petition-input';
import { PetitionMailService } from './petition-mail.service';
import { CURRENT_NOTICES, PRIVACY_NOTICE_VERSION } from './petition-notices';
import { RateLimiter } from './rate-limiter';

const ACCEPTED = { status: 'ACCEPTED', message: 'Sprawdź pocztę.' } as const;
const SIGN_FIELDS = [
  'petitionVersionId',
  'firstName',
  'lastName',
  'email',
  'city',
  'countryCode',
  'supportDeclared',
  'processingConsent',
  'adultDeclared',
  'privacyNoticeVersion',
  'updatesConsent',
] as const;

/**
 * Public signing flow (docs/petitions/specyfikacja-modulu.md, sections 2 and 4).
 * Responses are uniform so they never reveal whether an address has signed.
 */
@Injectable()
export class PetitionSignaturesService {
  // Specification: e.g. 5 submissions per 15 minutes per IP, 3 e-mails per hour per address.
  private readonly ipLimiter = new RateLimiter(5, 15 * 60_000);
  private readonly emailLimiter = new RateLimiter(3, 60 * 60_000);
  private readonly tokenIpLimiter = new RateLimiter(30, 15 * 60_000);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: PetitionMailService,
  ) {}

  async sign(slug: string, raw: unknown, ip: string) {
    this.ensureConfigured();
    if (!this.ipLimiter.take(`sign:${ip}`)) throw this.rateLimited();

    const body = new StrictBody(raw, SIGN_FIELDS);
    const petitionVersionId = body.int('petitionVersionId');
    const firstName = body.requiredString('firstName', 100);
    const lastName = body.requiredString('lastName', 100);
    const email = body.requiredString('email', 254, 3, EMAIL_PATTERN);
    const city = body.string('city', { max: 120, optional: true });
    const countryCode = body.string('countryCode', {
      max: 2,
      optional: true,
      pattern: COUNTRY_PATTERN,
    });
    body.mustBeTrue('supportDeclared');
    body.mustBeTrue('processingConsent');
    body.mustBeTrue('adultDeclared');
    const privacyNoticeVersion = body.requiredString(
      'privacyNoticeVersion',
      20,
    );
    const updatesConsent = body.boolean('updatesConsent');
    body.done();

    const petition = await this.activePetition(slug);
    if (petition.status !== PetitionStatus.ACTIVE) {
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_CLOSED');
    }

    if (
      petition.currentVersionId !== petitionVersionId ||
      privacyNoticeVersion !== PRIVACY_NOTICE_VERSION
    ) {
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_VERSION_OUTDATED');
    }

    const version = petition.currentVersion!;
    const normalizedEmail = normalizeEmail(email);
    const key = emailKey(normalizedEmail);
    if (!this.emailLimiter.take(`mail:${key}`)) throw this.rateLimited();

    const now = new Date();
    const consents = (
      signatureId: number,
    ): Prisma.PetitionConsentCreateManyInput[] => [
      this.consent(signatureId, PetitionConsentType.PROCESSING, now),
      ...(updatesConsent
        ? [this.consent(signatureId, PetitionConsentType.UPDATES, now)]
        : []),
    ];
    const personalData = {
      firstName,
      lastName,
      emailEncrypted: encrypt(normalizedEmail),
      city: city ?? null,
      countryCode: countryCode ?? null,
      privacyNoticeVersion,
      supportDeclaredAt: now,
      adultDeclaredAt: now,
    };

    const queued = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.petitionSignature.findUnique({
        where: {
          petitionVersionId_emailKey: {
            petitionVersionId: version.id,
            emailKey: key,
          },
        },
      });

      // A confirmed declaration is never overwritten by a new submission.
      // The page answers the same to everyone, so only the owner of the mailbox
      // learns that the address has already signed.
      if (existing?.status === SignatureStatus.CONFIRMED) {
        return this.notifyAlreadyConfirmed(tx, existing.id, {
          email: normalizedEmail,
          slug: petition.slug,
          title: version.title,
          version: version.version,
        });
      }

      let signatureId: number;
      if (!existing) {
        const created = await tx.petitionSignature.create({
          data: {
            ...personalData,
            petitionVersionId: version.id,
            emailKey: key,
          },
        });
        signatureId = created.id;
      } else if (existing.status === SignatureStatus.PENDING) {
        // Same address again while pending: refresh the data and the link, but keep
        // createdAt so repeated submissions cannot extend the 7-day retention.
        signatureId = existing.id;
        await tx.petitionSignature.update({
          where: { id: existing.id },
          data: personalData,
        });
        await tx.petitionConsent.deleteMany({ where: { signatureId } });
      } else {
        // EXPIRED or WITHDRAWN and not yet erased: a new declaration starts from scratch.
        signatureId = existing.id;
        await tx.petitionConsent.deleteMany({ where: { signatureId } });
        await tx.petitionToken.deleteMany({ where: { signatureId } });
        await tx.petitionSignature.update({
          where: { id: existing.id },
          data: {
            ...personalData,
            status: SignatureStatus.PENDING,
            createdAt: now,
            confirmedAt: null,
            withdrawnAt: null,
          },
        });
      }

      await tx.petitionConsent.createMany({ data: consents(signatureId) });
      await this.issueToken(
        tx,
        signatureId,
        PetitionTokenPurpose.CONFIRM,
        PetitionMailTemplate.CONFIRM_SIGNATURE,
        {
          email: normalizedEmail,
          slug: petition.slug,
          title: version.title,
          version: version.version,
        },
      );
      return true;
    });

    if (queued) void this.mail.processDue();
    return ACCEPTED;
  }

  async confirm(raw: unknown, ip: string) {
    const token = this.readToken(raw, ip);
    const record = await this.prisma.petitionToken.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        signature: { include: { version: { include: { currentOf: true } } } },
      },
    });

    if (
      !record ||
      record.purpose !== PetitionTokenPurpose.CONFIRM ||
      record.revokedAt
    )
      throw this.invalidToken();

    // Idempotent: reopening a used link reports success without counting again.
    if (record.usedAt) {
      if (record.signature.status === SignatureStatus.CONFIRMED)
        return { status: 'CONFIRMED' };
      throw this.invalidToken();
    }

    if (record.expiresAt <= new Date()) throw this.invalidToken();

    const petition = record.signature.version.currentOf;
    if (!petition || petition.status !== PetitionStatus.ACTIVE) {
      throw petitionError(HttpStatus.CONFLICT, 'PETITION_VERSION_INACTIVE');
    }

    await this.prisma.$transaction(async (tx) => {
      const used = await tx.petitionToken.updateMany({
        where: { id: record.id, usedAt: null, revokedAt: null },
        data: { usedAt: new Date() },
      });
      if (used.count !== 1) return;

      // A valid link counts even when the signature has been marked EXPIRED in
      // the meantime. Never report success for a signature that is not counted:
      // throwing also rolls back the use of the token.
      const confirmed = await tx.petitionSignature.updateMany({
        where: {
          id: record.signatureId,
          status: { in: [SignatureStatus.PENDING, SignatureStatus.EXPIRED] },
        },
        data: { status: SignatureStatus.CONFIRMED, confirmedAt: new Date() },
      });
      if (confirmed.count !== 1) throw this.invalidToken();
    });

    return { status: 'CONFIRMED' };
  }

  async resend(raw: unknown, ip: string) {
    const { slug, email } = this.readSlugEmail(raw, ip);
    const petition = await this.findPetition(slug);
    const version =
      petition?.status === PetitionStatus.ACTIVE
        ? petition.currentVersion
        : null;
    const key = emailKey(email);

    if (version && this.emailLimiter.take(`mail:${key}`)) {
      const queued = await this.prisma.$transaction(async (tx) => {
        const signature = await tx.petitionSignature.findUnique({
          where: {
            petitionVersionId_emailKey: {
              petitionVersionId: version.id,
              emailKey: key,
            },
          },
        });
        if (
          signature?.status !== SignatureStatus.PENDING &&
          signature?.status !== SignatureStatus.EXPIRED
        )
          return false;

        // createdAt stays: a new link must not extend the 7-day retention.
        await tx.petitionSignature.update({
          where: { id: signature.id },
          data: { status: SignatureStatus.PENDING },
        });
        await this.issueToken(
          tx,
          signature.id,
          PetitionTokenPurpose.CONFIRM,
          PetitionMailTemplate.CONFIRM_SIGNATURE,
          {
            email,
            slug: petition!.slug,
            title: version.title,
            version: version.version,
          },
        );
        return true;
      });
      if (queued) void this.mail.processDue();
    }

    return ACCEPTED;
  }

  /** Works for every version and also after the petition has been closed. */
  async requestWithdrawal(raw: unknown, ip: string) {
    const { slug, email } = this.readSlugEmail(raw, ip);
    const petition = await this.findPetition(slug);
    const key = emailKey(email);

    if (petition && this.emailLimiter.take(`mail:${key}`)) {
      const queued = await this.prisma.$transaction(async (tx) => {
        const signatures = await tx.petitionSignature.findMany({
          where: {
            emailKey: key,
            status: {
              in: [SignatureStatus.PENDING, SignatureStatus.CONFIRMED],
            },
            version: { petitionId: petition.id },
          },
          include: { version: true },
        });

        for (const signature of signatures) {
          await this.issueToken(
            tx,
            signature.id,
            PetitionTokenPurpose.WITHDRAW,
            PetitionMailTemplate.WITHDRAW_SIGNATURE,
            {
              email,
              slug: petition.slug,
              title: signature.version.title,
              version: signature.version.version,
            },
          );
        }
        return signatures.length > 0;
      });
      if (queued) void this.mail.processDue();
    }

    return ACCEPTED;
  }

  async withdraw(raw: unknown, ip: string) {
    const token = this.readToken(raw, ip);
    const record = await this.validToken(token, PetitionTokenPurpose.WITHDRAW);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      const used = await tx.petitionToken.updateMany({
        where: { id: record.id, usedAt: null },
        data: { usedAt: now },
      });
      if (used.count !== 1) return;

      // Leaves the counter and every mailing immediately; the retention job erases the data.
      await tx.petitionSignature.updateMany({
        where: {
          id: record.signatureId,
          status: {
            in: [
              SignatureStatus.PENDING,
              SignatureStatus.EXPIRED,
              SignatureStatus.CONFIRMED,
            ],
          },
        },
        data: { status: SignatureStatus.WITHDRAWN, withdrawnAt: now },
      });
      await tx.petitionMailOutbox.deleteMany({
        where: {
          signatureId: record.signatureId,
          status: PetitionOutboxStatus.PENDING,
        },
      });
      await tx.petitionConsent.updateMany({
        where: { signatureId: record.signatureId, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.petitionToken.updateMany({
        where: {
          signatureId: record.signatureId,
          usedAt: null,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });
    });

    return { status: 'WITHDRAWN' };
  }

  /** Revokes only the updates consent; the support itself stays. */
  async unsubscribe(raw: unknown, ip: string) {
    const token = this.readToken(raw, ip);
    const record = await this.validToken(
      token,
      PetitionTokenPurpose.UNSUBSCRIBE,
    );
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.petitionToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      }),
      this.prisma.petitionConsent.updateMany({
        where: {
          signatureId: record.signatureId,
          type: PetitionConsentType.UPDATES,
          revokedAt: null,
        },
        data: { revokedAt: now },
      }),
    ]);

    return { status: 'UNSUBSCRIBED' };
  }

  /** At most one notice a day, so nobody can flood a signatory's mailbox. */
  private async notifyAlreadyConfirmed(
    tx: Prisma.TransactionClient,
    signatureId: number,
    payload: { email: string; slug: string; title: string; version: number },
  ): Promise<boolean> {
    const recent = await tx.petitionMailOutbox.findFirst({
      where: {
        signatureId,
        template: PetitionMailTemplate.ALREADY_CONFIRMED,
        createdAt: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
      select: { id: true },
    });
    if (recent) return false;

    await this.mail.enqueue(
      tx,
      signatureId,
      PetitionMailTemplate.ALREADY_CONFIRMED,
      payload,
    );
    return true;
  }

  /** Creates a one-time link, revokes earlier ones and queues the e-mail. */
  async issueToken(
    tx: Prisma.TransactionClient,
    signatureId: number,
    purpose: PetitionTokenPurpose,
    template: PetitionMailTemplate,
    payload: { email: string; slug: string; title: string; version: number },
  ) {
    const now = new Date();
    // A new link invalidates the previous ones for the same purpose.
    await tx.petitionToken.updateMany({
      where: { signatureId, purpose, usedAt: null, revokedAt: null },
      data: { revokedAt: now },
    });
    const { token, tokenHash } = generateToken();
    await tx.petitionToken.create({
      data: {
        signatureId,
        purpose,
        tokenHash,
        expiresAt: new Date(now.getTime() + PETITION_TOKEN_TTL_MS),
      },
    });
    await this.mail.enqueue(tx, signatureId, template, { ...payload, token });
  }

  private async validToken(token: string, purpose: PetitionTokenPurpose) {
    const record = await this.prisma.petitionToken.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    if (
      !record ||
      record.purpose !== purpose ||
      record.usedAt ||
      record.revokedAt ||
      record.expiresAt <= new Date()
    ) {
      throw this.invalidToken();
    }

    return record;
  }

  private consent(
    signatureId: number,
    type: PetitionConsentType,
    grantedAt: Date,
  ): Prisma.PetitionConsentCreateManyInput {
    const notice =
      type === PetitionConsentType.PROCESSING
        ? CURRENT_NOTICES.PROCESSING_CONSENT
        : CURRENT_NOTICES.UPDATES_CONSENT;
    return {
      signatureId,
      type,
      noticeVersion: notice.version,
      textHash: notice.textHash,
      grantedAt,
    };
  }

  /** Without the encryption secrets nothing can be stored safely: answer 503, not a crash. */
  private ensureConfigured(): void {
    if (!petitionSecretsConfigured()) {
      throw petitionError(
        HttpStatus.SERVICE_UNAVAILABLE,
        'PETITION_UNAVAILABLE',
      );
    }
  }

  private readToken(raw: unknown, ip: string): string {
    this.ensureConfigured();
    if (!this.tokenIpLimiter.take(`token:${ip}`)) throw this.rateLimited();
    const body = new StrictBody(raw, ['token']);
    const token = body.requiredString('token', 100, 20, /^[A-Za-z0-9_-]+$/);
    body.done();
    return token;
  }

  private readSlugEmail(raw: unknown, ip: string) {
    this.ensureConfigured();
    if (!this.ipLimiter.take(`sign:${ip}`)) throw this.rateLimited();
    const body = new StrictBody(raw, ['slug', 'email']);
    const slug = body.requiredString('slug', 160, 1, SLUG_PATTERN);
    const email = normalizeEmail(
      body.requiredString('email', 254, 3, EMAIL_PATTERN),
    );
    body.done();
    return { slug, email };
  }

  private findPetition(slug: string) {
    return this.prisma.petition.findFirst({
      where: { slug, status: { not: PetitionStatus.DRAFT } },
      include: { currentVersion: true },
    });
  }

  private async activePetition(slug: string) {
    const petition = await this.findPetition(slug);
    if (!petition?.currentVersion?.publishedAt) {
      throw petitionError(HttpStatus.NOT_FOUND, 'PETITION_NOT_FOUND');
    }

    return petition;
  }

  private invalidToken() {
    return petitionError(HttpStatus.BAD_REQUEST, 'PETITION_TOKEN_INVALID');
  }

  private rateLimited() {
    return petitionError(HttpStatus.TOO_MANY_REQUESTS, 'PETITION_RATE_LIMITED');
  }
}
