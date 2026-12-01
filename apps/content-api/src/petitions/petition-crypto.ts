import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
} from 'node:crypto';

/**
 * Cryptographic helpers for the petitions module (docs/petitions/decyzje.md).
 *
 * - Addresses are deduplicated per petition version by an HMAC of the
 *   normalized address, so the database never needs the plain address to
 *   find duplicates.
 * - Addresses and outbox payloads are stored encrypted with AES-256-GCM.
 * - Tokens sent in e-mails carry 256 bits of entropy; only their SHA-256
 *   digest is stored.
 */

const TOKEN_BYTES = 32;
const IV_BYTES = 12;
const CIPHER_VERSION = 'v1';

export const PETITION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Trims the address and lower-cases the domain only. The local part is kept
 * as typed: dots and "+tags" may denote different mailboxes, and the
 * specification forbids treating different mailboxes as the same person.
 */
export function normalizeEmail(email: string): string {
  const trimmed = email.trim();
  const at = trimmed.lastIndexOf('@');
  if (at <= 0 || at === trimmed.length - 1) {
    return trimmed;
  }

  return `${trimmed.slice(0, at)}@${trimmed.slice(at + 1).toLowerCase()}`;
}

export function emailKey(
  email: string,
  secret = requiredSecret('PETITIONS_EMAIL_HMAC_KEY'),
): string {
  return createHmac('sha256', secret)
    .update(normalizeEmail(email), 'utf8')
    .digest('hex');
}

export function sha256Hex(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}

export function generateToken(): { token: string; tokenHash: string } {
  const token = randomBytes(TOKEN_BYTES).toString('base64url');
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token: string): string {
  return sha256Hex(token);
}

export function encrypt(plaintext: string, key = dataKey()): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [CIPHER_VERSION, iv, tag, ciphertext]
    .map((part) =>
      typeof part === 'string' ? part : part.toString('base64url'),
    )
    .join('.');
}

export function decrypt(payload: string, key = dataKey()): string {
  const [version, iv, tag, ciphertext] = payload.split('.');
  if (version !== CIPHER_VERSION || !iv || !tag || ciphertext === undefined) {
    throw new Error('Unsupported encrypted payload');
  }

  const decipher = createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(iv, 'base64url'),
  );
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertext, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}

/** Both secrets are present and the data key has the right format. */
export function petitionSecretsConfigured(): boolean {
  return (
    /^[0-9a-fA-F]{64}$/.test(process.env.PETITIONS_DATA_KEY ?? '') &&
    Boolean(process.env.PETITIONS_EMAIL_HMAC_KEY)
  );
}

/** PETITIONS_DATA_KEY: 32 bytes as 64 hex characters (openssl rand -hex 32). */
export function dataKey(): Buffer {
  const raw = requiredSecret('PETITIONS_DATA_KEY');
  if (!/^[0-9a-fA-F]{64}$/.test(raw)) {
    throw new Error(
      'PETITIONS_DATA_KEY must be 64 hex characters (openssl rand -hex 32)',
    );
  }

  return Buffer.from(raw, 'hex');
}

function requiredSecret(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required when the petitions module is enabled`);
  }

  return value;
}
