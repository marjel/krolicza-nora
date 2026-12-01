import { HttpStatus } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { sha256Hex } from './petition-crypto';
import { petitionError } from './petition-input';

/**
 * Petition documents are kept outside the public /api/uploads directory and
 * served only through the petitions controller, so draft PDFs are never
 * reachable before publication. Mounted as a separate volume in Docker.
 */
export const petitionFilesPath =
  process.env.PETITION_FILES_PATH ??
  join(__dirname, '..', '..', '..', 'petition-files');

export const MAX_PDF_BYTES = 20 * 1024 * 1024;

export async function storePdf(
  buffer: Buffer,
): Promise<{ pdfPath: string; pdfHash: string }> {
  if (!buffer.length || buffer.length > MAX_PDF_BYTES) {
    throw petitionError(HttpStatus.BAD_REQUEST, 'PETITION_PDF_INVALID');
  }

  // Signature check: the content must really be a PDF, whatever the client claims.
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw petitionError(HttpStatus.BAD_REQUEST, 'PETITION_PDF_INVALID');
  }

  await mkdir(petitionFilesPath, { recursive: true });
  const pdfPath = `${randomBytes(16).toString('hex')}.pdf`;
  await writeFile(join(petitionFilesPath, pdfPath), buffer, {
    flag: 'wx',
    mode: 0o640,
  });
  return { pdfPath, pdfHash: sha256Hex(buffer) };
}

export function readPdf(pdfPath: string): Promise<Buffer> {
  if (!/^[0-9a-f]{32}\.pdf$/.test(pdfPath)) {
    throw petitionError(HttpStatus.NOT_FOUND, 'PETITION_NOT_FOUND');
  }

  return readFile(join(petitionFilesPath, pdfPath));
}
