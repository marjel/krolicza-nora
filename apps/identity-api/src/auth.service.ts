import { Injectable, UnauthorizedException } from '@nestjs/common';
import { scryptSync, timingSafeEqual } from 'node:crypto';
import { PrismaService } from './prisma.service';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username }, include: { scopes: true } });
    if (!user || !user.isActive || !this.matches(password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return {
      id: user.id,
      username: user.username,
      role: user.role === 'ADMIN' ? 'admin' : 'user',
      scopes: user.scopes.map(({ scope }) => scope),
    };
  }

  private matches(password: string, stored: string): boolean {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    return timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(password, salt, 64));
  }
}
