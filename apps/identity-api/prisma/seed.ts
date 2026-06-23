import { scryptSync, randomBytes } from 'node:crypto';
import { PrismaClient } from '../src/generated/prisma';

const prisma = new PrismaClient({ datasourceUrl: process.env.IDENTITY_DATABASE_URL });
const hash = (password: string) => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
};

async function upsertUser(username: string, password: string, role: 'ADMIN' | 'USER', scopes: string[]) {
  const user = await prisma.user.upsert({
    where: { username },
    update: {
      email: username,
      role,
      isActive: true,
      emailConfirmedAt: new Date(),
      emailConfirmationToken: null,
      ...(role === 'ADMIN' ? { passwordHash: hash(password) } : {}),
    },
    create: {
      username,
      email: username,
      passwordHash: hash(password),
      role,
      emailConfirmedAt: new Date(),
    },
  });
  await prisma.userScope.deleteMany({ where: { userId: user.id } });
  await prisma.userScope.createMany({ data: scopes.map((scope) => ({ userId: user.id, scope })) });
}

async function main() {
  await upsertUser('admin', '@Pastuszek2016', 'ADMIN', ['content:read', 'content:write', 'blog:comment', 'commerce:order', 'commerce:manage', 'commerce:addresses']);
  await upsertUser('user', 'user', 'USER', ['content:read', 'blog:comment', 'commerce:order', 'commerce:addresses']);
}

main().finally(() => prisma.$disconnect());
