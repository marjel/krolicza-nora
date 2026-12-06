import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import {
  PetitionMailOutbox,
  PetitionMailTemplate,
  PetitionOutboxStatus,
  Prisma,
} from '../generated/prisma';
import { MailDeliveryError, MailService } from '../mail.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  PETITION_TOKEN_TTL_MS,
  decrypt,
  encrypt,
  hashToken,
} from './petition-crypto';

export interface OutboxPayload {
  email: string;
  /** Absent in ALREADY_CONFIRMED, which carries no one-time link. */
  token?: string;
  slug: string;
  title: string;
  version: number;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const WORKER_INTERVAL_MS = 30_000;

/** The provider rejected this very message (bad address); retrying rarely helps. */
const MAX_REJECTIONS = 6;
/** How long to wait before asking a provider that refuses everything again. */
const PROVIDER_PAUSE_MS = 15 * MINUTE;
const MAX_RETRY_DELAY_MS = 6 * HOUR;
/**
 * Unconfirmed signatures are erased after 7 days. Giving up after 5 leaves the
 * recipient time to use the link.
 */
const MAX_MESSAGE_AGE_MS = 5 * 24 * HOUR;

type Failure = 'provider' | 'rejected' | 'temporary';

/**
 * - provider: quota, billing or key problem; concerns every message, so it
 *   must not use up the attempts of this one,
 * - rejected: the provider refuses this message,
 * - temporary: network or server error.
 */
export function classifyMailError(error: unknown): Failure {
  if (!(error instanceof MailDeliveryError)) return 'temporary';
  if ([401, 402, 403, 429].includes(error.status)) return 'provider';
  if ([400, 422].includes(error.status)) return 'rejected';
  return 'temporary';
}

/** Reason for logs and the database; never contains addresses or tokens. */
export function describeMailError(error: unknown): string {
  if (error instanceof MailDeliveryError) {
    return `${error.status} ${error.code}`.trim();
  }
  return error instanceof Error ? error.name.slice(0, 100) : 'Error';
}

/**
 * Transactional e-mails go through PetitionMailOutbox: the row is written in
 * the same transaction as the signature, then sent by this worker with
 * retries. When the provider's quota runs out the whole queue waits for it.
 * The payload (with the raw token) is encrypted and wiped once sent.
 * Logs never contain addresses or tokens.
 */
@Injectable()
export class PetitionMailService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('PetitionMail');
  private timer?: NodeJS.Timeout;
  private running = false;
  private pausedUntil = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  onModuleInit(): void {
    if (!process.env.DATABASE_URL) return;
    this.timer = setInterval(() => void this.processDue(), WORKER_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async enqueue(
    tx: Prisma.TransactionClient,
    signatureId: number,
    template: PetitionMailTemplate,
    payload: OutboxPayload,
  ) {
    // The new link revokes the previous one, so a queued message with the old
    // link would only confuse the recipient and use up the quota.
    await tx.petitionMailOutbox.deleteMany({
      where: { signatureId, template, status: PetitionOutboxStatus.PENDING },
    });
    return tx.petitionMailOutbox.create({
      data: {
        signatureId,
        template,
        payloadEncrypted: encrypt(JSON.stringify(payload)),
      },
    });
  }

  /** Sends due messages; called after each enqueue and by the interval worker. */
  async processDue(): Promise<void> {
    if (this.running || Date.now() < this.pausedUntil) return;
    this.running = true;

    try {
      const due = await this.prisma.petitionMailOutbox.findMany({
        where: {
          status: PetitionOutboxStatus.PENDING,
          nextAttemptAt: { lte: new Date() },
        },
        orderBy: { id: 'asc' },
        take: 20,
      });

      for (const message of due) {
        if ((await this.sendOne(message)) === 'provider') {
          this.pausedUntil = Date.now() + PROVIDER_PAUSE_MS;
          break;
        }
      }
    } catch (error) {
      this.logger.error(`Outbox processing failed: ${(error as Error).name}`);
    } finally {
      this.running = false;
    }
  }

  private async sendOne(
    message: PetitionMailOutbox,
  ): Promise<'sent' | Failure> {
    const { id, template, attempts } = message;
    let payload: OutboxPayload;

    try {
      payload = JSON.parse(decrypt(message.payloadEncrypted)) as OutboxPayload;
      await this.mail.send({
        to: payload.email,
        ...this.render(template, payload),
      });
    } catch (error) {
      return this.recordFailure(message, error);
    }

    // updateMany: the row may have been replaced by a newer link or erased
    // together with the signature while the message was being sent.
    const sentAt = new Date();
    await this.prisma.petitionMailOutbox.updateMany({
      where: { id },
      data: {
        status: PetitionOutboxStatus.SENT,
        sentAt,
        attempts: attempts + 1,
        payloadEncrypted: '',
        lastError: null,
      },
    });
    // The message promises a link valid for 24 hours, counted from when it was
    // sent, not from when it entered the queue.
    if (payload.token) {
      await this.prisma.petitionToken.updateMany({
        where: {
          tokenHash: hashToken(payload.token),
          usedAt: null,
          revokedAt: null,
        },
        data: { expiresAt: new Date(sentAt.getTime() + PETITION_TOKEN_TTL_MS) },
      });
    }
    return 'sent';
  }

  private async recordFailure(
    message: PetitionMailOutbox,
    error: unknown,
  ): Promise<Failure> {
    const failure = classifyMailError(error);
    const lastError = describeMailError(error);
    const now = Date.now();
    const attempts = message.attempts + (failure === 'provider' ? 0 : 1);
    const failed =
      now - message.createdAt.getTime() >= MAX_MESSAGE_AGE_MS ||
      (failure === 'rejected' && attempts >= MAX_REJECTIONS);
    const delay =
      failure === 'provider'
        ? PROVIDER_PAUSE_MS
        : Math.min(MINUTE * 2 ** attempts, MAX_RETRY_DELAY_MS);

    this.logger.warn(
      failure === 'provider' && !failed
        ? `Mail provider refuses messages (${lastError}); the queue waits ${PROVIDER_PAUSE_MS / MINUTE} minutes`
        : `Outbox message ${message.id} attempt ${attempts} failed (${lastError})${failed ? '; giving up' : ''}`,
    );
    await this.prisma.petitionMailOutbox.updateMany({
      where: { id: message.id },
      data: {
        attempts,
        lastError,
        status: failed
          ? PetitionOutboxStatus.FAILED
          : PetitionOutboxStatus.PENDING,
        nextAttemptAt: new Date(now + delay),
        ...(failed ? { payloadEncrypted: '' } : {}),
      },
    });
    return failure;
  }

  render(
    template: PetitionMailTemplate,
    payload: OutboxPayload,
  ): { subject: string; text: string } {
    const base = (
      process.env.APP_PUBLIC_URL ?? 'https://krolicza-nora.com.pl'
    ).replace(/\/+$/, '');

    if (template === PetitionMailTemplate.ALREADY_CONFIRMED) {
      return {
        subject: 'Twój podpis jest już policzony — Królicza Nora',
        text: [
          `Otrzymaliśmy ponowną deklarację poparcia petycji „${payload.title}”, wersja ${payload.version}, z tego adresu e-mail.`,
          '',
          'Twój podpis jest już potwierdzony i policzony. Z jednego adresu e-mail liczymy jeden podpis, dlatego ponowna deklaracja nie została doliczona. Nie musisz nic więcej robić.',
          '',
          'Jeśli ponowna deklaracja nie pochodzi od Ciebie, zignoruj tę wiadomość.',
          '',
          'Poparcie możesz wycofać w każdej chwili:',
          `${base}/dzialania/petycje/${payload.slug}/wycofaj`,
          '',
          'Fundacja Królicza Nora',
        ].join('\n'),
      };
    }

    // The token travels in the URL fragment, so it never reaches server logs or Referer headers.
    const path =
      template === PetitionMailTemplate.CONFIRM_SIGNATURE
        ? 'potwierdz'
        : 'wycofaj';
    const link = `${base}/dzialania/petycje/${payload.slug}/${path}#token=${payload.token}`;

    if (template === PetitionMailTemplate.CONFIRM_SIGNATURE) {
      return {
        subject: 'Potwierdź poparcie petycji — Królicza Nora',
        text: [
          `Otrzymaliśmy deklarację poparcia petycji „${payload.title}”, wersja ${payload.version}.`,
          '',
          `Aby ją potwierdzić, otwórz poniższy link i wybierz „Potwierdzam”:`,
          link,
          '',
          'Link jest ważny przez 24 godziny.',
          'Jeśli ta deklaracja nie pochodzi od Ciebie, zignoruj tę wiadomość. Niepotwierdzona deklaracja nie zostanie uwzględniona w liczniku.',
          '',
          'Fundacja Królicza Nora',
        ].join('\n'),
      };
    }

    return {
      subject: 'Wycofanie poparcia petycji',
      text: [
        'Otrzymaliśmy prośbę o wycofanie poparcia.',
        '',
        'Otwórz poniższy link i potwierdź operację:',
        link,
        '',
        'Jeśli ta prośba nie pochodzi od Ciebie, zignoruj wiadomość. Link jest ważny przez 24 godziny.',
        '',
        'Fundacja Królicza Nora',
      ].join('\n'),
    };
  }
}
