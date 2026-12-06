import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Errors carry a code the frontend translates (PetitionErrorCode in
 * packages/contracts). They never echo submitted values back.
 */
export function petitionError(
  status: HttpStatus,
  code: string,
  fields?: string[],
): HttpException {
  return new HttpException(
    { statusCode: status, code, ...(fields?.length ? { fields } : {}) },
    status,
  );
}

export const notFound = () =>
  petitionError(HttpStatus.NOT_FOUND, 'PETITION_NOT_FOUND');

type Body = Record<string, unknown>;

/**
 * Strict reader for request bodies: unknown keys are rejected
 * (whitelist + forbidNonWhitelisted) and every problem is reported together.
 */
export class StrictBody {
  private readonly invalid = new Set<string>();
  private readonly body: Body;

  constructor(raw: unknown, allowed: readonly string[]) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw petitionError(HttpStatus.BAD_REQUEST, 'PETITION_VALIDATION');
    }

    this.body = raw as Body;
    const unknownKeys = Object.keys(this.body).filter(
      (key) => !allowed.includes(key),
    );
    if (unknownKeys.length) {
      throw petitionError(
        HttpStatus.BAD_REQUEST,
        'PETITION_VALIDATION',
        unknownKeys,
      );
    }
  }

  /** The untouched value, for nested input validated elsewhere. */
  raw(key: string): unknown {
    return this.body[key];
  }

  has(key: string): boolean {
    return this.body[key] !== undefined;
  }

  string(
    key: string,
    options: {
      min?: number;
      max: number;
      optional?: boolean;
      pattern?: RegExp;
    },
  ): string | undefined {
    const value = this.body[key];
    if (value === undefined || value === null || value === '') {
      if (!options.optional) this.invalid.add(key);
      return undefined;
    }

    if (typeof value !== 'string') {
      this.invalid.add(key);
      return undefined;
    }

    const trimmed = value.trim().normalize('NFC');
    const length = [...trimmed].length;
    if (
      length < (options.min ?? 1) ||
      length > options.max ||
      (options.pattern && !options.pattern.test(trimmed))
    ) {
      if (!(options.optional && length === 0)) this.invalid.add(key);
      return undefined;
    }

    return trimmed || undefined;
  }

  requiredString(key: string, max: number, min = 1, pattern?: RegExp): string {
    return this.string(key, { min, max, pattern }) ?? '';
  }

  int(key: string, optional = false): number | undefined {
    const value = this.body[key];
    if (value === undefined || value === null) {
      if (!optional) this.invalid.add(key);
      return undefined;
    }

    if (
      typeof value !== 'number' ||
      !Number.isSafeInteger(value) ||
      value < 1
    ) {
      this.invalid.add(key);
      return undefined;
    }

    return value;
  }

  mustBeTrue(key: string): void {
    if (this.body[key] !== true) this.invalid.add(key);
  }

  boolean(key: string, fallback = false): boolean {
    const value = this.body[key];
    if (value === undefined) return fallback;
    if (typeof value !== 'boolean') {
      this.invalid.add(key);
      return fallback;
    }

    return value;
  }

  date(key: string): Date | null | undefined {
    const value = this.body[key];
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    const date = typeof value === 'string' ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) {
      this.invalid.add(key);
      return undefined;
    }

    return date;
  }

  array(key: string): unknown[] {
    const value = this.body[key];
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
      this.invalid.add(key);
      return [];
    }

    return value;
  }

  fail(key: string): void {
    this.invalid.add(key);
  }

  /** Throws 400 listing every invalid field. */
  done(): void {
    if (this.invalid.size) {
      throw petitionError(HttpStatus.BAD_REQUEST, 'PETITION_VALIDATION', [
        ...this.invalid,
      ]);
    }
  }
}

/** Pragmatic address check; the confirmation e-mail is the real verification. */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const COUNTRY_PATTERN = /^[A-Z]{2}$/;
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
