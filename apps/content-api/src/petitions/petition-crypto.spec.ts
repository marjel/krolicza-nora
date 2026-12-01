import { decrypt, emailKey, encrypt, generateToken, hashToken, normalizeEmail } from './petition-crypto';

describe('petition-crypto', () => {
  const key = Buffer.alloc(32, 7);

  describe('normalizeEmail', () => {
    it('trims and lower-cases only the domain', () => {
      expect(normalizeEmail('  Jan.Kowalski+petycja@Example.COM ')).toBe('Jan.Kowalski+petycja@example.com');
    });

    it('keeps dots and plus tags in the local part', () => {
      expect(normalizeEmail('a.b@example.com')).not.toBe(normalizeEmail('ab@example.com'));
      expect(normalizeEmail('ab+x@example.com')).not.toBe(normalizeEmail('ab@example.com'));
    });
  });

  describe('emailKey', () => {
    it('is stable for the same mailbox regardless of domain case and whitespace', () => {
      expect(emailKey(' jan@EXAMPLE.com', 'secret')).toBe(emailKey('jan@example.com', 'secret'));
    });

    it('depends on the secret and does not contain the address', () => {
      const value = emailKey('jan@example.com', 'secret');
      expect(value).toMatch(/^[0-9a-f]{64}$/);
      expect(value).not.toBe(emailKey('jan@example.com', 'other'));
    });
  });

  describe('tokens', () => {
    it('generates 256-bit tokens and stores only their digest', () => {
      const { token, tokenHash } = generateToken();
      expect(Buffer.from(token, 'base64url')).toHaveLength(32);
      expect(tokenHash).toBe(hashToken(token));
      expect(tokenHash).not.toContain(token);
    });

    it('generates different tokens each time', () => {
      expect(generateToken().token).not.toBe(generateToken().token);
    });
  });

  describe('encryption', () => {
    it('round-trips and uses a fresh IV every time', () => {
      const first = encrypt('jan@example.com', key);
      const second = encrypt('jan@example.com', key);
      expect(first).not.toBe(second);
      expect(first).not.toContain('jan');
      expect(decrypt(first, key)).toBe('jan@example.com');
    });

    it('rejects tampered ciphertext and a wrong key', () => {
      const payload = encrypt('jan@example.com', key);
      const parts = payload.split('.');
      parts[3] = Buffer.from('tampered').toString('base64url');
      expect(() => decrypt(parts.join('.'), key)).toThrow();
      expect(() => decrypt(payload, Buffer.alloc(32, 8))).toThrow();
    });
  });
});
