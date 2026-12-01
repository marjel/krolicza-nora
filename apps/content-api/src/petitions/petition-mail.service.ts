import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import {
  PetitionMailTemplate,
  PetitionOutboxStatus,
  Prisma,
} from '../generated/prisma';
import { MailService } from '../mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { decrypt, encrypt } from './petition-crypto';
import { petitionsEnabled } from './petitions-enabled.guard';

export interface OutboxPayload {
  email: string;
  token: string;
  slug: string;
  title: string;
  version: number;
}

const MAX_ATTEMPTS = 6;
const WORKER_INTERVAL_MS = 30_000;

/**
 * Transactional e-mails go through PetitionMailOutbox: the row is written in
 * the same transaction as the signature, then sent by this worker with
 * retries. The payload (with the raw token) is encrypted and wiped once sent.
 * Logs never contain addresses or tokens.
 */
@Injectable()
export class PetitionMailService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('PetitionMail');
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  onModuleInit(): void {
    if (!petitionsEnabled() || !process.env.DATABASE_URL) return;
    this.timer = setInterval(() => void this.processDue(), WORKER_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  enqueue(
    tx: Prisma.TransactionClient,
    signatureId: number,
    template: PetitionMailTemplate,
    payload: OutboxPayload,
  ) {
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
    if (this.running) return;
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
        await this.sendOne(
          message.id,
          message.template,
          message.payloadEncrypted,
          message.attempts,
        );
      }
    } catch (error) {
      this.logger.error(`Outbox processing failed: ${(error as Error).name}`);
    } finally {
      this.running = false;
    }
  }

  private async sendOne(
    id: number,
    template: PetitionMailTemplate,
    payloadEncrypted: string,
    attempts: number,
  ) {
    try {
      const payload = JSON.parse(decrypt(payloadEncrypted)) as OutboxPayload;
      await this.mail.send({
        to: payload.email,
        ...this.render(template, payload),
      });
      await this.prisma.petitionMailOutbox.update({
        where: { id },
        data: {
          status: PetitionOutboxStatus.SENT,
          sentAt: new Date(),
          attempts: attempts + 1,
          payloadEncrypted: '',
          lastError: null,
        },
      });
    } catch (error) {
      const nextAttempts = attempts + 1;
      const failed = nextAttempts >= MAX_ATTEMPTS;
      // Error names only: messages from mail providers may echo the address.
      const lastError = (error as Error).name?.slice(0, 100) ?? 'Error';
      this.logger.warn(
        `Outbox message ${id} attempt ${nextAttempts} failed (${lastError})${failed ? '; giving up' : ''}`,
      );
      await this.prisma.petitionMailOutbox.update({
        where: { id },
        data: {
          attempts: nextAttempts,
          lastError,
          status: failed
            ? PetitionOutboxStatus.FAILED
            : PetitionOutboxStatus.PENDING,
          nextAttemptAt: new Date(Date.now() + 60_000 * 2 ** nextAttempts),
          ...(failed ? { payloadEncrypted: '' } : {}),
        },
      });
    }
  }

  render(
    template: PetitionMailTemplate,
    payload: OutboxPayload,
  ): { subject: string; text: string } {
    const base = (
      process.env.APP_PUBLIC_URL ?? 'https://krolicza-nora.com.pl'
    ).replace(/\/+$/, '');
    // The token travels in the URL fragment, so it never reaches server logs or Referer headers.
    const path =
      template === PetitionMailTemplate.CONFIRM_SIGNATURE
        ? 'potwierdz'
        : 'wycofaj';
    const link = `${base}/petycje/${payload.slug}/${path}#token=${payload.token}`;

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
