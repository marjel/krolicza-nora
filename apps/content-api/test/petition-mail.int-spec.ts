import { PetitionDocumentsService } from '../src/petitions/petition-documents.service';
import { PetitionMailService } from '../src/petitions/petition-mail.service';
import { PRIVACY_NOTICE_VERSION } from '../src/petitions/petition-notices';
import { PetitionRecoveryService } from '../src/petitions/petition-recovery.service';
import { PetitionRetentionService } from '../src/petitions/petition-retention.service';
import { PetitionSignaturesService } from '../src/petitions/petition-signatures.service';
import { PetitionsService } from '../src/petitions/petitions.service';
import { MailDeliveryError, MailMessage } from '../src/mail.service';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * Runs against a real MySQL with migrations applied (CI "migrations" job):
 *   DATABASE_URL=... npm run test:integration
 * Creates its own petition and removes it afterwards.
 */
const HOUR = 60 * 60 * 1000;
const slug = `test-${Date.now()}`;

describe('petition mail delivery on a real database', () => {
  const prisma = new PrismaService();
  const inbox: MailMessage[] = [];
  let quotaExceeded = false;
  let versionId: number;
  let petitionId: number;
  let person = 0;

  const provider = {
    send: (message: MailMessage) => {
      if (quotaExceeded) {
        return Promise.reject(
          new MailDeliveryError('quota', 429, 'daily_quota_exceeded'),
        );
      }
      inbox.push(message);
      return Promise.resolve({ ok: true });
    },
  };
  // A new instance per use: the pause after a refused message lives in memory.
  const queue = () => new PetitionMailService(prisma, provider as never);
  // Signing only queues here; tests decide when the worker runs.
  const idle = () => {
    const mail = queue();
    jest.spyOn(mail, 'processDue').mockResolvedValue(undefined);
    return new PetitionSignaturesService(prisma, mail);
  };
  const retention = new PetitionRetentionService(prisma);
  const recovery = () => new PetitionRecoveryService(prisma, idle());
  const petitions = new PetitionsService(
    prisma,
    new PetitionDocumentsService(prisma),
  );

  const declare = (email: string) =>
    idle().sign(
      slug,
      {
        petitionVersionId: versionId,
        firstName: 'Jan',
        lastName: 'Testowy',
        email,
        supportDeclared: true,
        processingConsent: true,
        adultDeclared: true,
        privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
      },
      `ip-${email}`,
    );
  const sign = async () => {
    const email = `person${(person += 1)}@example.com`;
    await declare(email);
    const signature = await prisma.petitionSignature.findFirstOrThrow({
      where: { petitionVersionId: versionId },
      orderBy: { id: 'desc' },
    });
    return { id: signature.id, email };
  };
  const tokenFor = (email: string) => {
    const message = inbox.filter((m) => m.to === email).pop();
    return /#token=([\w-]+)/.exec(message?.text ?? '')?.[1] ?? '';
  };
  const status = async (id: number) =>
    (await prisma.petitionSignature.findUniqueOrThrow({ where: { id } }))
      .status;
  const age = (id: number, hours: number) =>
    prisma.petitionSignature.update({
      where: { id },
      data: { createdAt: new Date(Date.now() - hours * HOUR) },
    });
  const count = async () => (await petitions.stats(slug)).confirmedCount;

  beforeAll(async () => {
    process.env.PETITIONS_DATA_KEY = 'b'.repeat(64);
    process.env.PETITIONS_EMAIL_HMAC_KEY = 'test';
    await prisma.$connect();
    const petition = await prisma.petition.create({
      data: {
        slug,
        status: 'ACTIVE',
        publishedAt: new Date(),
        versions: {
          create: {
            version: 1,
            title: 'Test',
            summary: 'Test',
            content: 'Test',
            publishedAt: new Date(),
          },
        },
      },
      include: { versions: true },
    });
    petitionId = petition.id;
    versionId = petition.versions[0].id;
    await prisma.petition.update({
      where: { id: petitionId },
      data: { currentVersionId: versionId },
    });
  });

  beforeEach(() => {
    quotaExceeded = false;
  });

  afterAll(async () => {
    await prisma.petitionSignature.deleteMany({
      where: { petitionVersionId: versionId },
    });
    await prisma.petition.update({
      where: { id: petitionId },
      data: { currentVersionId: null },
    });
    await prisma.petition.delete({ where: { id: petitionId } });
    await prisma.$disconnect();
  });

  it('delivers a working link even when the quota returns after more than a day', async () => {
    quotaExceeded = true;
    const { id, email } = await sign();
    await queue().processDue();
    expect(
      await prisma.petitionMailOutbox.findFirst({ where: { signatureId: id } }),
    ).toMatchObject({
      status: 'PENDING',
      attempts: 0,
      lastError: '429 daily_quota_exceeded',
    });

    await age(id, 30);
    await prisma.petitionToken.updateMany({
      where: { signatureId: id },
      data: { expiresAt: new Date(Date.now() - 6 * HOUR) },
    });
    await retention.run();
    expect(await status(id)).toBe('PENDING');

    quotaExceeded = false;
    await prisma.petitionMailOutbox.updateMany({
      where: { signatureId: id },
      data: { nextAttemptAt: new Date(Date.now() - 1000) },
    });
    await queue().processDue();
    await retention.run();
    const before = await count();
    await idle().confirm({ token: tokenFor(email) }, 'ip');
    expect(await status(id)).toBe('CONFIRMED');
    expect(await count()).toBe(before + 1);
  });

  it('counts a valid link used after the signature was marked EXPIRED', async () => {
    const { id, email } = await sign();
    await queue().processDue();
    await prisma.petitionSignature.update({
      where: { id },
      data: { status: 'EXPIRED' },
    });
    const before = await count();
    await idle().confirm({ token: tokenFor(email) }, 'ip');
    await idle().confirm({ token: tokenFor(email) }, 'ip');
    expect(await count()).toBe(before + 1);
  });

  it('tells only the mailbox owner that the address has already signed', async () => {
    const { id, email } = await sign();
    const firstAnswer = await declare(`person${(person += 1)}@example.com`);
    await queue().processDue();
    await idle().confirm({ token: tokenFor(email) }, 'ip');
    const before = await count();

    expect(await declare(email)).toEqual(firstAnswer);
    await queue().processDue();
    await declare(email);
    await queue().processDue();

    const received = inbox.filter((m) => m.to === email);
    expect(received).toHaveLength(2);
    expect(received[1].subject).toContain('już policzony');
    expect(received[1].text).not.toContain('token');
    expect(await status(id)).toBe('CONFIRMED');
    expect(await count()).toBe(before);
  });

  it('still expires signatures whose link has run out', async () => {
    const { id, email } = await sign();
    await queue().processDue();
    await age(id, 30);
    await prisma.petitionToken.updateMany({
      where: { signatureId: id },
      data: { expiresAt: new Date(Date.now() - HOUR) },
    });
    await retention.run();
    expect(await status(id)).toBe('EXPIRED');
    await expect(
      idle().confirm({ token: tokenFor(email) }, 'ip'),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('reissues abandoned links once and only with apply', async () => {
    const { id, email } = await sign();
    await prisma.petitionMailOutbox.updateMany({
      where: { signatureId: id },
      data: { status: 'FAILED', payloadEncrypted: '' },
    });
    await age(id, 40);
    // Its link was valid for 24 hours from signing and was never sent.
    await prisma.petitionToken.updateMany({
      where: { signatureId: id },
      data: { expiresAt: new Date(Date.now() - 16 * HOUR) },
    });
    await retention.run();
    expect(await status(id)).toBe('EXPIRED');

    expect((await recovery().reissueLinks([id], false)).reissued).toBe(1);
    expect(await status(id)).toBe('EXPIRED');

    const result = await recovery().reissueLinks([id, id, 2_000_000_000], true);
    expect(result).toMatchObject({ reissued: 1, missing: 1 });
    expect((await recovery().reissueLinks([id], true)).alreadyServed).toBe(1);

    await queue().processDue();
    await retention.run();
    expect(await status(id)).toBe('PENDING');
    await idle().confirm({ token: tokenFor(email) }, 'ip');
    expect(await status(id)).toBe('CONFIRMED');
    expect((await recovery().reissueLinks([id], true)).settled).toBe(1);
  });

  it('restores confirmations that were reported but not counted', async () => {
    const { id } = await sign();
    const usedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
    await prisma.petitionToken.updateMany({
      where: { signatureId: id },
      data: { usedAt },
    });
    await prisma.petitionSignature.update({
      where: { id },
      data: { status: 'EXPIRED' },
    });
    const before = await count();
    expect(await recovery().restoreLateConfirmations(false)).toBe(1);
    expect(await count()).toBe(before);
    expect(await recovery().restoreLateConfirmations(true)).toBe(1);
    expect(await count()).toBe(before + 1);
    expect(await recovery().restoreLateConfirmations(true)).toBe(0);
  });

  it('queues only the newest link and erases everything after 7 days', async () => {
    const { id, email } = await sign();
    await idle().resend({ slug, email }, 'ip-resend');
    expect(
      await prisma.petitionMailOutbox.count({ where: { signatureId: id } }),
    ).toBe(1);

    await age(id, 7 * 24 + 1);
    await retention.run();
    expect(
      await prisma.petitionSignature.findUnique({ where: { id } }),
    ).toBeNull();
    expect(
      await prisma.petitionMailOutbox.count({ where: { signatureId: id } }),
    ).toBe(0);
  });
});
