import { HttpException } from '@nestjs/common';

import { PetitionMailTemplate } from '../generated/prisma';
import { encrypt } from './petition-crypto';
import { sanitizePetitionHtml } from './petition-html';
import { EMAIL_PATTERN, StrictBody } from './petition-input';
import { PetitionMailService } from './petition-mail.service';
import { CURRENT_NOTICES, PRIVACY_NOTICE_VERSION } from './petition-notices';
import { csvCell, versionContentHash } from './petitions-admin.service';
import { RateLimiter } from './rate-limiter';

function errorBody(fn: () => unknown): Record<string, unknown> {
  try {
    fn();
  } catch (error) {
    return (error as HttpException).getResponse() as Record<string, unknown>;
  }
  throw new Error('expected an error');
}

describe('StrictBody', () => {
  it('rejects unknown fields (forbidNonWhitelisted)', () => {
    expect(errorBody(() => new StrictBody({ email: 'a@b.pl', isAdmin: true }, ['email']))).toMatchObject({
      code: 'PETITION_VALIDATION',
      fields: ['isAdmin'],
    });
  });

  it('reports every invalid field together and never echoes values', () => {
    const body = new StrictBody({ firstName: ' ', email: 'not-an-email', supportDeclared: 'true' }, ['firstName', 'email', 'supportDeclared']);
    body.requiredString('firstName', 100);
    body.requiredString('email', 254, 3, EMAIL_PATTERN);
    body.mustBeTrue('supportDeclared');
    const response = errorBody(() => body.done());
    expect(response.fields).toEqual(['firstName', 'email', 'supportDeclared']);
    expect(JSON.stringify(response)).not.toContain('not-an-email');
  });

  it('accepts Unicode names and trims them', () => {
    const body = new StrictBody({ firstName: '  Zażółć Gęślą  ' }, ['firstName']);
    expect(body.requiredString('firstName', 100)).toBe('Zażółć Gęślą');
    body.done();
  });

  it('treats empty optional fields as missing', () => {
    const body = new StrictBody({ city: '', countryCode: undefined }, ['city', 'countryCode']);
    expect(body.string('city', { max: 120, optional: true })).toBeUndefined();
    expect(body.string('countryCode', { max: 2, optional: true })).toBeUndefined();
    body.done();
  });
});

describe('RateLimiter', () => {
  it('allows up to the limit within the window and recovers afterwards', () => {
    const limiter = new RateLimiter(3, 1000);
    expect([0, 1, 2, 3].map((t) => limiter.take('k', t))).toEqual([true, true, true, false]);
    expect(limiter.take('other', 3)).toBe(true);
    expect(limiter.take('k', 1001)).toBe(true);
  });
});

describe('csvCell', () => {
  it('neutralizes spreadsheet formulas and escapes quotes', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+48')).toBe(`"'+48"`);
    expect(csvCell('Poznań')).toBe('"Poznań"');
    expect(csvCell(null)).toBe('""');
  });
});

describe('versionContentHash', () => {
  const version = {
    title: 'T',
    summary: 'S',
    content: '<p>C</p>',
    recipients: [{ name: 'Sejm', description: null, address: null, websiteUrl: null }],
  };

  it('is deterministic and covers recipients', () => {
    expect(versionContentHash(version)).toBe(versionContentHash({ ...version }));
    expect(versionContentHash(version)).not.toBe(versionContentHash({ ...version, recipients: [{ ...version.recipients[0], name: 'Senat' }] }));
  });
});

describe('sanitizePetitionHtml', () => {
  it('removes scripts, event handlers and javascript: links', () => {
    const html = sanitizePetitionHtml('<p onclick="x()">A<script>alert(1)</script><a href="javascript:alert(1)">l</a><a href="https://sejm.gov.pl">s</a></p>');
    expect(html).not.toMatch(/script|onclick|javascript:/);
    expect(html).toContain('<a href="https://sejm.gov.pl" rel="noopener noreferrer">s</a>');
  });
});

describe('notices', () => {
  it('versions every consent text with its hash', () => {
    for (const notice of Object.values(CURRENT_NOTICES)) {
      expect(notice.version).toBe(PRIVACY_NOTICE_VERSION);
      expect(notice.textHash).toMatch(/^[0-9a-f]{64}$/);
    }
  });
});

describe('PetitionMailService', () => {
  const service = new PetitionMailService({} as never, {} as never);
  const payload = { email: 'jan@example.com', token: 'tok_123', slug: 'zakaz', title: 'Petycja', version: 2 };

  it('puts the token in the URL fragment and keeps the address out of the link', () => {
    process.env.APP_PUBLIC_URL = 'https://krolicza-nora.com.pl/';
    const message = service.render(PetitionMailTemplate.CONFIRM_SIGNATURE, payload);
    expect(message.subject).toBe('Potwierdź poparcie petycji — Królicza Nora');
    expect(message.text).toContain('https://krolicza-nora.com.pl/petycje/zakaz/potwierdz#token=tok_123');
    expect(message.text).toContain('„Petycja”, wersja 2');
    expect(message.text).not.toContain('jan@example.com');
  });

  it('marks sent messages and wipes the encrypted payload', async () => {
    process.env.PETITIONS_DATA_KEY = 'a'.repeat(64);
    const update = jest.fn().mockResolvedValue({});
    const send = jest.fn().mockResolvedValue({ ok: true });
    const prisma = {
      petitionMailOutbox: {
        findMany: jest.fn().mockResolvedValue([
          { id: 1, template: PetitionMailTemplate.WITHDRAW_SIGNATURE, payloadEncrypted: encrypt(JSON.stringify(payload)), attempts: 0 },
        ]),
        update,
      },
    };
    await new PetitionMailService(prisma as never, { send } as never).processDue();
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ to: 'jan@example.com', subject: 'Wycofanie poparcia petycji' }));
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'SENT', payloadEncrypted: '' }) }));
  });
});
