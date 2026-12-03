import { NestFactory } from '@nestjs/core';

import { AppModule } from '../app.module';
import { PetitionRecoveryService } from '../petitions/petition-recovery.service';

/**
 * Repairs petition signatures after a mail outage (docs/petitions/decyzje.md):
 * - queues new confirmation links for the signature ids given on stdin,
 * - counts people who confirmed in time but were not counted.
 *
 * Only reports what it would do unless called with --apply. Prints numbers
 * only, never personal data. The running content-api sends the queued messages.
 *
 *   node dist/src/scripts/petition-links.js [--apply] < ids.txt
 */
export function parseSignatureIds(input: string): number[] {
  const lines = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const invalid = lines.filter((line) => !/^[1-9]\d{0,9}$/.test(line));
  if (invalid.length) {
    throw new Error(
      `Expected one signature id per line, ${invalid.length} line(s) are not numbers`,
    );
  }
  return [...new Set(lines.map(Number))];
}

async function readStdin(): Promise<string> {
  if (process.stdin.isTTY) return '';
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString('utf8');
}

async function main(): Promise<void> {
  const apply = process.argv.includes('--apply');
  const ids = parseSignatureIds(await readStdin());
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const recovery = app.get(PetitionRecoveryService);
    const links = await recovery.reissueLinks(ids, apply);
    const restoredConfirmations =
      await recovery.restoreLateConfirmations(apply);
    console.log(
      JSON.stringify(
        {
          mode: apply ? 'APPLIED' : 'DRY RUN - nothing changed',
          given: ids.length,
          links,
          restoredConfirmations,
        },
        null,
        2,
      ),
    );
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Failed');
    process.exit(1);
  });
}
