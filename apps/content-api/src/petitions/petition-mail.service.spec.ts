import {
  PetitionMailTemplate,
  PetitionOutboxStatus,
} from '../generated/prisma';
import { MailDeliveryError, providerErrorCode } from '../mail.service';
import { parseSignatureIds } from '../scripts/petition-links';
import { encrypt } from './petition-crypto';
import {
  PetitionMailService,
  classifyMailError,
  describeMailError,
} from './petition-mail.service';

const DAY = 24 * 60 * 60 * 1000;
const quota = new MailDeliveryError(
  'Mail API responded with 429: jan@example.com',
  429,
  'daily_quota_exceeded',
);

function setup(count = 1, createdAt = new Date()) {
  const payload = {
    email: 'jan@example.com',
    token: 'tok',
    slug: 'p',
    title: 'P',
    version: 1,
  };
  const rows = Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    signatureId: i + 1,
    template: PetitionMailTemplate.CONFIRM_SIGNATURE,
    payloadEncrypted: encrypt(JSON.stringify(payload)),
    attempts: 0,
    createdAt,
  }));
  const updateOutbox = jest.fn().mockResolvedValue({ count: 1 });
  const updateToken = jest.fn().mockResolvedValue({ count: 1 });
  const send = jest.fn().mockResolvedValue({ ok: true });
  const prisma = {
    petitionMailOutbox: {
      findMany: jest.fn().mockResolvedValue(rows),
      updateMany: updateOutbox,
    },
    petitionToken: { updateMany: updateToken },
  };
  const service = new PetitionMailService(prisma as never, { send } as never);
  const warn = jest
    .spyOn((service as any).logger, 'warn')
    .mockImplementation(() => undefined);
  const saved = (call = 0) => updateOutbox.mock.calls[call][0].data;
  return { service, rows, send, updateOutbox, updateToken, warn, saved };
}

describe('petition mail queue', () => {
  beforeAll(() => {
    process.env.PETITIONS_DATA_KEY = 'a'.repeat(64);
  });
  afterEach(() => jest.restoreAllMocks());

  it('waits for the quota without using up attempts or asking again at once', async () => {
    const { service, send, saved, updateOutbox } = setup(3);
    send.mockRejectedValue(quota);

    await service.processDue();
    await service.processDue();

    expect(send).toHaveBeenCalledTimes(1);
    expect(updateOutbox).toHaveBeenCalledTimes(1);
    expect(saved()).toMatchObject({
      attempts: 0,
      status: PetitionOutboxStatus.PENDING,
      lastError: '429 daily_quota_exceeded',
    });
    expect(saved()).not.toHaveProperty('payloadEncrypted');

    const later = Date.now() + 16 * 60_000;
    jest.spyOn(Date, 'now').mockReturnValue(later);
    send.mockResolvedValue({ ok: true });
    await service.processDue();
    expect(send).toHaveBeenCalledTimes(4);
  });

  it('logs the reason but never the address', async () => {
    const { service, send, warn } = setup();
    send.mockRejectedValue(quota);
    await service.processDue();
    expect(warn.mock.calls[0][0]).toContain('daily_quota_exceeded');
    expect(warn.mock.calls[0][0]).not.toContain('jan@example.com');
  });

  it('counts the 24 hours of the link from sending', async () => {
    const { service, updateToken, saved } = setup();
    await service.processDue();
    expect(saved()).toMatchObject({ status: 'SENT', payloadEncrypted: '' });
    const { expiresAt } = updateToken.mock.calls[0][0].data;
    expect(expiresAt.getTime() - saved().sentAt.getTime()).toBe(DAY);
  });

  it('gives up on a rejected message after 6 attempts, on network errors after 5 days', async () => {
    const rejected = setup();
    rejected.rows[0].attempts = 5;
    rejected.send.mockRejectedValue(new MailDeliveryError('x', 400, 'bad'));
    await rejected.service.processDue();
    expect(rejected.saved()).toMatchObject({
      status: 'FAILED',
      payloadEncrypted: '',
    });

    const network = setup(1, new Date(Date.now() - 4 * DAY));
    network.rows[0].attempts = 30;
    network.send.mockRejectedValue(new TypeError('fetch failed'));
    await network.service.processDue();
    expect(network.saved().status).toBe('PENDING');

    const old = setup(1, new Date(Date.now() - 5 * DAY));
    old.send.mockRejectedValue(quota);
    await old.service.processDue();
    expect(old.saved().status).toBe('FAILED');
  });

  it('recognizes provider problems and provider error codes', () => {
    const status = (s: number) =>
      classifyMailError(new MailDeliveryError('', s, ''));
    expect([401, 402, 403, 429].map(status)).toEqual(Array(4).fill('provider'));
    expect([400, 422].map(status)).toEqual(['rejected', 'rejected']);
    expect(status(503)).toBe('temporary');
    expect(describeMailError(new TypeError('jan@example.com'))).toBe(
      'TypeError',
    );
    expect(providerErrorCode('{"name":"daily_quota_exceeded"}')).toBe(
      'daily_quota_exceeded',
    );
    expect(providerErrorCode('{"code":"not_enough_credits"}')).toBe(
      'not_enough_credits',
    );
    expect(providerErrorCode('{"code":"jan@example.com"}')).toBe('');
    expect(providerErrorCode('<html>')).toBe('');
  });
});

describe('already confirmed notice', () => {
  it('says the signature counts once and contains no one-time link', () => {
    const { service } = setup();
    const { subject, text } = service.render(
      PetitionMailTemplate.ALREADY_CONFIRMED,
      { email: 'jan@example.com', slug: 'zakaz', title: 'Petycja', version: 1 },
    );
    expect(subject).toContain('już policzony');
    expect(text).toContain('ponowna deklaracja nie została doliczona');
    expect(text).toContain('/dzialania/petycje/zakaz/wycofaj');
    expect(text).not.toContain('token');
    expect(text).not.toContain('jan@example.com');
  });
});

describe('parseSignatureIds', () => {
  it('reads one id per line and refuses anything else', () => {
    expect(parseSignatureIds('12\n7\r\n12\n\n')).toEqual([12, 7]);
    expect(parseSignatureIds('')).toEqual([]);
    expect(() => parseSignatureIds('signatureId\n12')).toThrow('1 line(s)');
    expect(() => parseSignatureIds('12 OR 1=1')).toThrow();
  });
});

describe('petition buttons', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { readButtons, storedButtons } =
    require('./petition-buttons') as typeof import('./petition-buttons');

  it('accepts labels and site or https links', () => {
    expect(
      readButtons({
        sign: ' Poprzyj petycję ',
        download: '',
        links: [
          { label: 'Fundacja', url: '/fundacja' },
          { label: 'Zbiórka', url: 'https://example.org/zbiorka' },
        ],
      }),
    ).toEqual({
      sign: 'Poprzyj petycję',
      download: null,
      withdraw: null,
      links: [
        { label: 'Fundacja', url: '/fundacja' },
        { label: 'Zbiórka', url: 'https://example.org/zbiorka' },
      ],
    });
  });

  it('refuses unsafe links, unknown fields and too many links', () => {
    const link = (url: string) => readButtons({ links: [{ label: 'x', url }] });
    expect(link('javascript:alert(1)')).toBeNull();
    expect(link('//evil.example')).toBeNull();
    expect(link('http://example.org')).toBeNull();
    expect(readButtons({ sign: 'a'.repeat(61) })).toBeNull();
    expect(readButtons({ color: 'red' })).toBeNull();
    expect(
      readButtons({ links: Array(6).fill({ label: 'x', url: '/a' }) }),
    ).toBeNull();
    expect(storedButtons(null)).toEqual({
      sign: null,
      download: null,
      withdraw: null,
      links: [],
    });
  });
});
