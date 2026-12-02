import { Injectable } from '@nestjs/common';
import { Socket, connect as connectNet } from 'node:net';
import { TLSSocket, connect as connectTls } from 'node:tls';

export interface MailMessage {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html?: string;
}

type MailTransport = 'api' | 'smtp' | 'log';

/**
 * The mail provider answered with an error. `code` is the provider's
 * machine-readable reason (e.g. daily_quota_exceeded) and is safe to log;
 * `message` may echo the recipient's address and is not.
 */
export class MailDeliveryError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = 'MailDeliveryError';
  }
}

/** Brevo reports the reason in "code", Resend in "name". */
export function providerErrorCode(body: string): string {
  try {
    const parsed = JSON.parse(body) as { code?: unknown; name?: unknown };
    const code = parsed.code ?? parsed.name;
    return typeof code === 'string' && /^[\w.-]{1,60}$/.test(code) ? code : '';
  } catch {
    return '';
  }
}

@Injectable()
export class MailService {
  async send(message: MailMessage): Promise<{ ok: true; transport: MailTransport }> {
    const endpoint = this.env('MAIL_API_URL');
    const token = this.env('MAIL_API_TOKEN') ?? process.env.BREVO_API_KEY;
    if (endpoint && token) {
      await this.sendApi(endpoint, token, message);
      return { ok: true, transport: 'api' };
    }

    if (this.env('SMTP_HOST')) {
      await this.sendSmtp(message);
      return { ok: true, transport: 'smtp' };
    }

    if (!endpoint) {
      console.info('[mail:content-api]', JSON.stringify(message, null, 2));
      return { ok: true, transport: 'log' };
    }

    throw new Error('Mail API token is required when MAIL_API_URL is configured');
  }

  private async sendApi(endpoint: string, token: string, message: MailMessage): Promise<void> {
    const payload = this.apiPayload(endpoint, message);
    const response = await globalThis.fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(this.isBrevoEndpoint(endpoint) ? { 'api-key': token } : { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      throw new MailDeliveryError(
        `Mail API responded with ${response.status}${details ? `: ${details}` : ''}`,
        response.status,
        providerErrorCode(details),
      );
    }
  }

  private async sendSmtp(message: MailMessage): Promise<void> {
    const host = this.env('SMTP_HOST') ?? '';
    const port = Number(this.env('SMTP_PORT') ?? (this.env('SMTP_SECURE') === 'true' ? 465 : 587));
    const user = this.env('SMTP_USER') ?? '';
    const pass = this.env('SMTP_PASS') ?? '';
    const secure = this.env('SMTP_SECURE') === 'true';
    const socket = secure ? await this.openTls(host, port) : await this.openPlain(host, port);
    const smtp = new SmtpSession(socket);

    try {
      await smtp.expect(220);
      await smtp.command(`EHLO ${this.env('SMTP_HELO') ?? 'krolicza-nora.local'}`, 250);

      if (!secure && this.env('SMTP_STARTTLS') !== 'false') {
        await smtp.command('STARTTLS', 220);
        const upgraded = await this.upgradeTls(socket, host);
        smtp.replaceSocket(upgraded);
        await smtp.command(`EHLO ${this.env('SMTP_HELO') ?? 'krolicza-nora.local'}`, 250);
      }

      if (user && pass) {
        await smtp.command('AUTH LOGIN', 334);
        await smtp.command(Buffer.from(user).toString('base64'), 334);
        await smtp.command(Buffer.from(pass).toString('base64'), 235);
      }

      const from = this.fromAddress();
      await smtp.command(`MAIL FROM:<${from}>`, 250);
      await smtp.command(`RCPT TO:<${message.to}>`, [250, 251]);
      await smtp.command('DATA', 354);
      await smtp.writeData(this.mimeMessage(message, from));
      await smtp.expect(250);
      await smtp.command('QUIT', 221);
    } finally {
      socket.destroy();
    }
  }

  private openPlain(host: string, port: number): Promise<Socket> {
    return new Promise((resolve, reject) => {
      const socket = connectNet({ host, port }, () => resolve(socket));
      socket.once('error', reject);
    });
  }

  private openTls(host: string, port: number): Promise<TLSSocket> {
    return new Promise((resolve, reject) => {
      const socket = connectTls({ host, port, servername: host }, () => resolve(socket));
      socket.once('error', reject);
    });
  }

  private upgradeTls(socket: Socket, host: string): Promise<TLSSocket> {
    return new Promise((resolve, reject) => {
      const upgraded = connectTls({ socket, servername: host }, () => resolve(upgraded));
      upgraded.once('error', reject);
    });
  }

  private mimeMessage(message: MailMessage, from: string): string {
    const boundary = `kn-${Date.now().toString(36)}`;
    const headers = [
      `From: ${this.fromHeader()}`,
      `To: <${message.to}>`,
      `Subject: ${this.encodeHeader(message.subject)}`,
      'MIME-Version: 1.0',
      message.replyTo ? `Reply-To: <${message.replyTo}>` : '',
      message.html ? `Content-Type: multipart/alternative; boundary="${boundary}"` : 'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: 8bit',
      `Return-Path: <${from}>`,
    ].filter(Boolean);

    if (!message.html) {
      return `${headers.join('\r\n')}\r\n\r\n${this.escapeData(message.text)}\r\n.`;
    }

    const body = [
      `--${boundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: 8bit',
      '',
      message.text,
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: 8bit',
      '',
      message.html,
      `--${boundary}--`,
    ].join('\r\n');

    return `${headers.join('\r\n')}\r\n\r\n${this.escapeData(body)}\r\n.`;
  }

  private fromHeader(): string {
    return process.env.CONTENT_MAIL_FROM ?? process.env.MAIL_FROM ?? 'Królicza Nora <formularz@krolicza-nora.com.pl>';
  }

  private env(name: string): string | undefined {
    return process.env[`CONTENT_${name}`] ?? process.env[name];
  }

  private fromAddress(): string {
    const from = this.fromHeader();
    return from.match(/<([^>]+)>/)?.[1] ?? from;
  }

  private fromName(): string {
    const from = this.fromHeader();
    return from.match(/^(.+?)\s*</)?.[1]?.trim().replace(/^"|"$/g, '') ?? 'Królicza Nora';
  }

  private apiPayload(endpoint: string, message: MailMessage): unknown {
    if (this.isBrevoEndpoint(endpoint)) {
      return {
        sender: { name: this.fromName(), email: this.fromAddress() },
        to: [{ email: message.to }],
        replyTo: message.replyTo ? { email: message.replyTo } : undefined,
        subject: message.subject,
        textContent: message.text,
        htmlContent: message.html ?? message.text.replace(/\n/g, '<br>'),
      };
    }

    if (this.isResendEndpoint(endpoint)) {
      return {
        from: this.fromHeader(),
        to: [message.to],
        reply_to: message.replyTo,
        subject: message.subject,
        text: message.text,
        html: message.html ?? message.text.replace(/\n/g, '<br>'),
      };
    }

    return {
      from: this.fromHeader(),
      ...message,
    };
  }

  private isBrevoEndpoint(endpoint: string): boolean {
    return endpoint.includes('brevo.com') || endpoint.includes('/v3/smtp/email');
  }

  private isResendEndpoint(endpoint: string): boolean {
    return endpoint.includes('resend.com') || endpoint.includes('/emails');
  }

  private encodeHeader(value: string): string {
    return /[^\x00-\x7F]/.test(value) ? `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=` : value;
  }

  private escapeData(value: string): string {
    return value.replace(/\r?\n\./g, '\r\n..');
  }
}

class SmtpSession {
  private buffer = '';
  private waiters: Array<(line: string) => void> = [];

  constructor(private socket: Socket | TLSSocket) {
    this.bindSocket(socket);
  }

  replaceSocket(socket: Socket | TLSSocket): void {
    this.socket = socket;
    this.buffer = '';
    this.bindSocket(socket);
  }

  command(command: string, expected: number | number[]): Promise<void> {
    this.socket.write(`${command}\r\n`);
    return this.expect(expected);
  }

  writeData(data: string): void {
    this.socket.write(`${data}\r\n`);
  }

  async expect(expected: number | number[]): Promise<void> {
    const allowed = Array.isArray(expected) ? expected : [expected];
    const line = await this.nextResponse();
    const code = Number(line.slice(0, 3));
    if (!allowed.includes(code)) {
      throw new Error(`SMTP expected ${allowed.join('/')} but received: ${line}`);
    }
  }

  private bindSocket(socket: Socket | TLSSocket): void {
    socket.on('data', (chunk) => this.push(chunk.toString('utf8')));
  }

  private push(chunk: string): void {
    this.buffer += chunk;
    let index = this.buffer.indexOf('\n');
    while (index >= 0) {
      const raw = this.buffer.slice(0, index + 1);
      this.buffer = this.buffer.slice(index + 1);
      const line = raw.trimEnd();
      if (/^\d{3} /.test(line)) {
        this.waiters.shift()?.(line);
      }
      index = this.buffer.indexOf('\n');
    }
  }

  private nextResponse(): Promise<string> {
    return new Promise((resolve) => this.waiters.push(resolve));
  }
}
