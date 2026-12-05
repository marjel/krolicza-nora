import { randomBytes, scryptSync } from 'node:crypto';

import { PrismaClient } from '../src/generated/prisma';

const prisma = new PrismaClient();

function requireLocalDatabase(): void {
  const databaseUrl = process.env.IDENTITY_DATABASE_URL;
  const hostname = databaseUrl ? new URL(databaseUrl).hostname : '';
  if (!['localhost', '127.0.0.1', '::1'].includes(hostname)) {
    throw new Error('Identity seed is restricted to a local database.');
  }
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

async function main(): Promise<void> {
  requireLocalDatabase();
  const user = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {
      email: 'admin@localhost.local',
      passwordHash: hashPassword('admin'),
      role: 'ADMIN',
      isActive: true,
      emailConfirmedAt: new Date(),
      emailConfirmationToken: null,
    },
    create: {
      username: 'admin',
      email: 'admin@localhost.local',
      passwordHash: hashPassword('admin'),
      role: 'ADMIN',
      isActive: true,
      emailConfirmedAt: new Date(),
    },
  });

  const scopes = [
    'content:read',
    'content:write',
    'cms:admin',
    'blog:comment',
    'commerce:order',
    'commerce:manage',
    'commerce:addresses',
  ];
  for (const scope of scopes) {
    await prisma.userScope.upsert({
      where: { userId_scope: { userId: user.id, scope } },
      update: {},
      create: { userId: user.id, scope },
    });
  }

  console.log('Local Identity seed complete: admin/admin');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
