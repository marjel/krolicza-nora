import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { PrismaService } from './prisma.service';

interface RegisterUserDto {
  username?: string;
  email?: string;
  password?: string;
}

interface UpdateProfileDto {
  username?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  city?: string;
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username }, include: { scopes: true } });
    if (!user || !user.isActive || !this.matches(password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (!user.emailConfirmedAt && user.role !== 'ADMIN') {
      throw new UnauthorizedException('Confirm email before login');
    }
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role === 'ADMIN' ? 'admin' : 'user',
      scopes: user.scopes.map(({ scope }) => scope),
      profile: {
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        city: user.city,
      },
    };
  }

  async register(body: RegisterUserDto) {
    const username = body.username?.trim();
    const email = body.email?.trim().toLowerCase();
    const password = body.password ?? '';

    if (!username || !email || password.length < 6) {
      throw new BadRequestException('Username, email and password with at least 6 characters are required');
    }

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ username }, { email }] },
    });
    if (existing) {
      throw new BadRequestException('Username or email already exists');
    }

    const confirmationToken = randomBytes(24).toString('hex');
    const user = await this.prisma.user.create({
      data: {
        username,
        email,
        passwordHash: this.hash(password),
        emailConfirmationToken: confirmationToken,
        scopes: {
          create: [
            { scope: 'content:read' },
            { scope: 'blog:comment' },
          ],
        },
      },
      include: { scopes: true },
    });

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      requiresEmailConfirmation: true,
      confirmationToken,
    };
  }

  async confirmEmail(token: string) {
    if (!token) {
      throw new BadRequestException('Confirmation token is required');
    }

    const user = await this.prisma.user.findUnique({ where: { emailConfirmationToken: token } });
    if (!user) {
      throw new BadRequestException('Invalid confirmation token');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        emailConfirmedAt: new Date(),
        emailConfirmationToken: null,
      },
    });

    return { ok: true };
  }

  async profile(username: string) {
    const user = await this.requireUser(username);
    return this.profileResponse(user);
  }

  async updateProfile(username: string, body: UpdateProfileDto) {
    const user = await this.requireUser(username);
    const nextUsername = body.username?.trim() || user.username;

    if (nextUsername !== user.username) {
      const existing = await this.prisma.user.findUnique({ where: { username: nextUsername } });
      if (existing) {
        throw new BadRequestException('Username already exists');
      }
    }

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        username: nextUsername,
        firstName: body.firstName?.trim() || null,
        lastName: body.lastName?.trim() || null,
        phone: body.phone?.trim() || null,
        city: body.city?.trim() || null,
      },
      include: { scopes: true },
    });

    return this.profileResponse(updated);
  }

  private async requireUser(username: string) {
    const user = await this.prisma.user.findUnique({ where: { username }, include: { scopes: true } });
    if (!user) {
      throw new UnauthorizedException('Invalid session');
    }

    return user;
  }

  private profileResponse(user: Awaited<ReturnType<AuthService['requireUser']>>) {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role === 'ADMIN' ? 'admin' : 'user',
      scopes: user.scopes.map(({ scope }) => scope),
      profile: {
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        city: user.city,
      },
    };
  }

  private hash(password: string): string {
    const salt = randomBytes(16).toString('hex');
    return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
  }

  private matches(password: string, stored: string): boolean {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    return timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(password, salt, 64));
  }
}
