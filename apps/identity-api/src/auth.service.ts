import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { MailService } from './mail.service';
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
  deliveryAddresses?: unknown[];
}

interface SessionTokenPayload {
  sub?: string;
  username?: string;
  email?: string;
  role?: string;
  scopes?: string[];
  exp?: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  async login(username: string, password: string) {
    const identifier = username.trim();
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ username: identifier }, { email: identifier.toLowerCase() }] },
      include: { scopes: true },
    });
    if (!user || !user.isActive || !this.matches(password, user.passwordHash)) {
      throw new UnauthorizedException('Nieprawidłowa nazwa użytkownika lub hasło.');
    }
    if (!user.emailConfirmedAt && user.role !== 'ADMIN') {
      throw new UnauthorizedException('Potwierdź adres e-mail przed logowaniem.');
    }
    const scopes = user.scopes.map(({ scope }) => scope);
    return {
      ...this.profileResponse(user),
      token: this.createSessionToken({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        scopes,
      }),
    };
  }

  async forgotPassword(rawEmail: string) {
    const email = rawEmail.trim().toLowerCase();
    if (!this.isEmail(email)) {
      throw new BadRequestException('Podaj prawidłowy adres e-mail.');
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user?.isActive) {
      const token = randomBytes(32).toString('hex');
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          passwordResetTokenHash: this.tokenHash(token),
          passwordResetExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      await this.deliverPasswordResetEmail(user.email, user.username, token);
    }

    return { message: 'Jeśli konto z tym adresem istnieje, wysłaliśmy link do ustawienia nowego hasła.' };
  }

  async resetPassword(token: string, password: string) {
    if (!token || password.length < 8) {
      throw new BadRequestException('Link jest nieprawidłowy lub hasło ma mniej niż 8 znaków.');
    }
    const user = await this.prisma.user.findUnique({ where: { passwordResetTokenHash: this.tokenHash(token) } });
    if (!user?.passwordResetExpiresAt || user.passwordResetExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Link do zmiany hasła jest nieprawidłowy lub wygasł. Poproś o nowy link.');
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: this.hash(password), passwordResetTokenHash: null, passwordResetExpiresAt: null },
    });
    return { message: 'Hasło zostało zmienione. Możesz się teraz zalogować.' };
  }

  async validateSession(authorization: string) {
    const session = this.verifySessionToken(authorization);
    if (!session?.sub) {
      throw new UnauthorizedException('Sesja użytkownika jest nieprawidłowa lub wygasła.');
    }

    const user = await this.prisma.user.findUnique({ where: { id: session.sub }, include: { scopes: true } });
    if (!user?.isActive) {
      throw new UnauthorizedException('Użytkownik nie jest aktywny.');
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role === 'ADMIN' ? 'admin' : 'user',
      scopes: user.scopes.map(({ scope }) => scope),
    };
  }

  async register(body: RegisterUserDto) {
    const username = body.username?.trim();
    const email = body.email?.trim().toLowerCase();
    const password = body.password ?? '';

    if (!username || !email || password.length < 6) {
      throw new BadRequestException('Podaj nazwę użytkownika, e-mail i hasło o długości co najmniej 6 znaków.');
    }

    const confirmationToken = randomBytes(24).toString('hex');
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ username }, { email }] },
      include: { scopes: true },
    });

    if (existing) {
      if (existing.emailConfirmedAt || existing.role === 'ADMIN') {
        if (existing.email === email) {
          throw new BadRequestException('Konto z tym adresem e-mail już istnieje.');
        }
        throw new BadRequestException('Ta nazwa użytkownika jest już zajęta.');
      }

      if (existing.email !== email) {
        throw new BadRequestException('Ta nazwa użytkownika jest już zajęta.');
      }

      const usernameTaken = existing.username !== username
        ? await this.prisma.user.findUnique({ where: { username } })
        : null;
      if (usernameTaken) {
        throw new BadRequestException('Ta nazwa użytkownika jest już zajęta.');
      }

      const user = await this.prisma.user.update({
        where: { id: existing.id },
        data: {
          username,
          passwordHash: this.hash(password),
          emailConfirmationToken: confirmationToken,
        },
        include: { scopes: true },
      });

      await this.deliverConfirmationEmail(user.email, user.username, confirmationToken);

      return {
        id: user.id,
        username: user.username,
        email: user.email,
        requiresEmailConfirmation: true,
        resent: true,
        confirmationToken: process.env.MAIL_DEV_EXPOSE_TOKEN === 'true' ? confirmationToken : undefined,
      };
    }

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
            { scope: 'commerce:order' },
            { scope: 'commerce:addresses' },
          ],
        },
      },
      include: { scopes: true },
    });

    await this.deliverConfirmationEmail(user.email, user.username, confirmationToken);

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      requiresEmailConfirmation: true,
      confirmationToken: process.env.MAIL_DEV_EXPOSE_TOKEN === 'true' ? confirmationToken : undefined,
    };
  }

  async confirmEmail(token: string) {
    if (!token) {
      throw new BadRequestException('Token potwierdzający jest wymagany.');
    }

    const user = await this.prisma.user.findUnique({ where: { emailConfirmationToken: token } });
    if (!user) {
      throw new BadRequestException('Nieprawidłowy token potwierdzający.');
    }

    const name = user.firstName?.trim() || user.username;

    if (user.emailConfirmedAt) {
      return {
        status: 'already-confirmed',
        name,
      };
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        emailConfirmedAt: new Date(),
      },
    });

    return {
      status: 'confirmed',
      name,
    };
  }

  async resendUnconfirmedConfirmationEmails(limit?: number) {
    const users = await this.prisma.user.findMany({
      where: {
        emailConfirmedAt: null,
        role: 'USER',
      },
      orderBy: { createdAt: 'asc' },
      take: this.normalizeLimit(limit),
    });

    const result = {
      total: users.length,
      sent: 0,
      failed: 0,
      failures: [] as Array<{ userId: string; email: string; error: string }>,
    };

    for (const user of users) {
      const confirmationToken = user.emailConfirmationToken ?? randomBytes(24).toString('hex');

      try {
        if (!user.emailConfirmationToken) {
          await this.prisma.user.update({
            where: { id: user.id },
            data: { emailConfirmationToken: confirmationToken },
          });
        }

        await this.deliverConfirmationEmail(user.email, user.username, confirmationToken);
        result.sent += 1;
      } catch (error) {
        result.failed += 1;
        result.failures.push({
          userId: user.id,
          email: user.email,
          error: error instanceof Error ? error.message : 'Nieznany błąd wysyłki.',
        });
      }
    }

    return result;
  }

  async health() {
    let database: 'ok' | 'error' = 'ok';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'error';
    }
    return {
      service: 'identity-api',
      status: database === 'ok' ? 'ok' : 'degraded',
      database,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  async profile(authorization: string) {
    const user = await this.requireAuthenticatedUser(authorization);
    return this.profileResponse(user);
  }

  async listAdminUsers(authorization: string) {
    await this.requireAdminUser(authorization);
    const users = await this.prisma.user.findMany({
      include: { scopes: true },
      orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
    });

    return users.map((user) => ({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role === 'ADMIN' ? 'admin' : 'user',
      isActive: user.isActive,
      emailConfirmedAt: user.emailConfirmedAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      scopes: user.scopes.map(({ scope }) => scope),
    }));
  }

  async updateAdminUserAccess(
    authorization: string,
    targetUserId: string,
    body: { role?: 'admin' | 'user' | 'ADMIN' | 'USER'; scopes?: string[]; isActive?: boolean },
  ) {
    const admin = await this.requireAdminUser(authorization);
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      include: { scopes: true },
    });
    if (!target) {
      throw new NotFoundException('Nie znaleziono użytkownika.');
    }

    const nextRole: 'ADMIN' | 'USER' =
      body.role !== undefined
        ? (String(body.role).toUpperCase() === 'ADMIN' ? 'ADMIN' : 'USER')
        : target.role;
    const nextIsActive = body.isActive !== undefined ? Boolean(body.isActive) : target.isActive;

    // Guardrail 1: admin cannot demote or deactivate themselves
    if (target.id === admin.id && (nextRole !== 'ADMIN' || !nextIsActive)) {
      throw new BadRequestException(
        'Nie możesz odebrać sobie uprawnień administratora ani zablokować własnego konta.',
      );
    }

    // Guardrail 2: at least one active ADMIN must remain in the system
    const losingActiveAdmin = target.role === 'ADMIN' && target.isActive && (nextRole !== 'ADMIN' || !nextIsActive);
    if (losingActiveAdmin) {
      const activeAdmins = await this.prisma.user.count({
        where: { role: 'ADMIN', isActive: true },
      });
      if (activeAdmins <= 1) {
        throw new BadRequestException('W systemie musi pozostać co najmniej jeden aktywny administrator.');
      }
    }

    const allowedScopes = new Set([
      'content:read',
      'content:write',
      'cms:admin',
      'blog:comment',
      'blog:manage',
      'adoptions:manage',
      'analytics:read',
      'commerce:order',
      'commerce:manage',
      'commerce:addresses',
      'social:profile',
      'social:rabbit',
      'social:post',
    ]);

    const nextScopes = Array.isArray(body.scopes)
      ? [...new Set(body.scopes.map((s) => String(s).trim()).filter((s) => allowedScopes.has(s)))]
      : null;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (nextScopes !== null) {
        await tx.userScope.deleteMany({ where: { userId: target.id } });
        if (nextScopes.length > 0) {
          await tx.userScope.createMany({
            data: nextScopes.map((scope) => ({ userId: target.id, scope })),
            skipDuplicates: true,
          });
        }
      }

      return tx.user.update({
        where: { id: target.id },
        data: {
          role: nextRole,
          isActive: nextIsActive,
        },
        include: { scopes: true },
      });
    });

    const response = {
      id: updated.id,
      username: updated.username,
      email: updated.email,
      role: updated.role === 'ADMIN' ? 'admin' : 'user',
      isActive: updated.isActive,
      emailConfirmedAt: updated.emailConfirmedAt,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      scopes: updated.scopes.map(({ scope }) => scope),
    };

    const roleSummary = response.role === 'admin'
      ? 'Administrator'
      : response.scopes.filter((s) => ['blog:manage', 'adoptions:manage', 'cms:admin', 'analytics:read', 'commerce:manage'].includes(s)).join(', ') || 'Użytkownik';
    void this.recordInternalAudit(
      admin,
      'UPDATE_ACCESS',
      'user',
      updated.id,
      `Zmieniono dostęp dla ${updated.username} (${roleSummary}, konto ${updated.isActive ? 'aktywne' : 'zablokowane'})`,
    );

    return response;
  }

  async confirmAdminUserEmail(authorization: string, targetUserId: string) {
    const admin = await this.requireAdminUser(authorization);
    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      include: { scopes: true },
    });
    if (!target) {
      throw new NotFoundException('Nie znaleziono użytkownika.');
    }

    const updated = await this.prisma.user.update({
      where: { id: target.id },
      data: {
        emailConfirmedAt: target.emailConfirmedAt ?? new Date(),
        emailConfirmationToken: null,
      },
      include: { scopes: true },
    });

    void this.recordInternalAudit(
      admin,
      'CONFIRM_EMAIL',
      'user',
      updated.id,
      `Ręcznie potwierdzono adres e-mail dla ${updated.username}`,
    );

    return {
      id: updated.id,
      username: updated.username,
      email: updated.email,
      role: updated.role === 'ADMIN' ? 'admin' : 'user',
      isActive: updated.isActive,
      emailConfirmedAt: updated.emailConfirmedAt,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      scopes: updated.scopes.map(({ scope }) => scope),
    };
  }

  async resendAdminUserConfirmation(authorization: string, targetUserId: string) {
    const admin = await this.requireAdminUser(authorization);
    const target = await this.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!target) {
      throw new NotFoundException('Nie znaleziono użytkownika.');
    }
    if (target.emailConfirmedAt) {
      throw new BadRequestException('Adres e-mail tego użytkownika jest już potwierdzony.');
    }

    const confirmationToken = randomBytes(24).toString('hex');
    await this.prisma.user.update({
      where: { id: target.id },
      data: { emailConfirmationToken: confirmationToken },
    });

    await this.deliverConfirmationEmail(target.email, target.username, confirmationToken);

    void this.recordInternalAudit(
      admin,
      'RESEND_CONFIRMATION',
      'user',
      target.id,
      `Ponownie wysłano link potwierdzający do ${target.username}`,
    );

    return { ok: true, message: `Wysłano ponownie link potwierdzający na ${target.email}.` };
  }

  private async recordInternalAudit(
    actor: { id: string; username: string; email: string },
    action: string,
    entityType: string,
    entityId: string | null,
    summary: string,
  ): Promise<void> {
    const baseUrl = (process.env.CONTENT_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
    const payload = JSON.stringify({
      actorUserId: actor.id,
      actorName: actor.username || actor.email || 'admin',
      action,
      entityType,
      entityId,
      summary,
    });
    const timestamp = String(Date.now());
    const signature = createHmac('sha256', this.sessionSecret())
      .update(`audit:${timestamp}:${payload}`)
      .digest('base64url');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      await globalThis.fetch(`${baseUrl}/api/cms/internal/audit-logs`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-audit-timestamp': timestamp,
          'x-internal-audit-signature': signature,
        },
        body: payload,
        signal: controller.signal,
      });
    } catch {
      // Never block user management if audit forwarding times out
    } finally {
      clearTimeout(timer);
    }
  }

  async shopProfile(authorization: string) {
    const user = await this.requireAuthenticatedUser(authorization);
    if (!this.hasAnyScope(user, ['commerce:addresses', 'commerce:order'])) {
      throw new ForbiddenException('Brak uprawnień do danych sklepowych konta.');
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      city: user.city,
      deliveryAddresses: Array.isArray(user.deliveryAddresses) ? user.deliveryAddresses : [],
    };
  }

  async socialProfile(authorization: string) {
    const user = await this.requireAuthenticatedUser(authorization);
    if (!user.socialTermsAcceptedAt || !this.hasAnyScope(user, ['social:profile'])) {
      throw new ForbiddenException('Udział w społeczności jest wyłączony. Zaakceptuj regulamin społeczności, aby go włączyć.');
    }

    return {
      id: user.id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      city: user.city,
      socialTermsAcceptedAt: user.socialTermsAcceptedAt,
      scopes: user.scopes.map(({ scope }) => scope).filter((scope) => scope.startsWith('social:')),
    };
  }

  async optInSocial(authorization: string, acceptedTerms: boolean) {
    if (!acceptedTerms) {
      throw new BadRequestException('Akceptacja regulaminu społeczności jest wymagana.');
    }

    const user = await this.requireAuthenticatedUser(authorization);
    const socialScopes = ['social:profile', 'social:rabbit', 'social:post'];

    for (const scope of socialScopes) {
      await this.prisma.userScope.upsert({
        where: { userId_scope: { userId: user.id, scope } },
        update: {},
        create: { userId: user.id, scope },
      });
    }

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        socialTermsAcceptedAt: user.socialTermsAcceptedAt ?? new Date(),
      },
      include: { scopes: true },
    });

    const scopes = updated.scopes.map(({ scope }) => scope);
    return {
      ...this.profileResponse(updated),
      token: this.createSessionToken({
        id: updated.id,
        username: updated.username,
        email: updated.email,
        role: updated.role,
        scopes,
      }),
    };
  }

  async updateProfile(authorization: string, body: UpdateProfileDto) {
    const user = await this.requireAuthenticatedUser(authorization);
    const nextUsername = body.username?.trim() || user.username;

    if (nextUsername !== user.username) {
      const existing = await this.prisma.user.findUnique({ where: { username: nextUsername } });
      if (existing) {
        throw new BadRequestException('Ta nazwa użytkownika jest już zajęta.');
      }
    }

    if (body.deliveryAddresses !== undefined && !this.hasAnyScope(user, ['commerce:addresses'])) {
      throw new ForbiddenException('Brak uprawnień do zapisu adresów dostawy.');
    }

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        username: nextUsername,
        firstName: body.firstName?.trim() || null,
        lastName: body.lastName?.trim() || null,
        phone: body.phone?.trim() || null,
        city: body.city?.trim() || null,
        deliveryAddresses: body.deliveryAddresses === undefined ? undefined : this.normalizeDeliveryAddresses(body.deliveryAddresses),
      },
      include: { scopes: true },
    });

    const scopes = updated.scopes.map(({ scope }) => scope);
    return {
      ...this.profileResponse(updated),
      token: this.createSessionToken({
        id: updated.id,
        username: updated.username,
        email: updated.email,
        role: updated.role,
        scopes,
      }),
    };
  }

  private async requireAuthenticatedUser(authorization: string) {
    const session = this.verifySessionToken(authorization);
    if (!session?.sub) {
      throw new UnauthorizedException('Sesja użytkownika jest nieprawidłowa lub wygasła.');
    }

    const user = await this.prisma.user.findUnique({ where: { id: session.sub }, include: { scopes: true } });
    if (!user?.isActive) {
      throw new UnauthorizedException('Użytkownik nie jest aktywny.');
    }

    return user;
  }

  private async requireAdminUser(authorization: string) {
    const user = await this.requireAuthenticatedUser(authorization);
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Wymagane są uprawnienia administratora.');
    }
    return user;
  }

  private hasAnyScope(user: { role: string; scopes: Array<{ scope: string }> }, required: string[]): boolean {
    if (user.role === 'ADMIN') return true;
    const userScopes = new Set(user.scopes.map(({ scope }) => scope));
    return required.some((scope) => userScopes.has(scope));
  }

  private profileResponse(user: Awaited<ReturnType<AuthService['requireAuthenticatedUser']>>) {
    const canReadAddresses = this.hasAnyScope(user, ['commerce:addresses']);
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role === 'ADMIN' ? 'admin' : 'user',
      scopes: user.scopes.map(({ scope }) => scope),
      socialTermsAcceptedAt: user.socialTermsAcceptedAt,
      profile: {
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        city: user.city,
        ...(canReadAddresses
          ? { deliveryAddresses: Array.isArray(user.deliveryAddresses) ? user.deliveryAddresses : [] }
          : {}),
      },
    };
  }

  private createSessionToken(user: { id: string; username: string; email: string; role: string; scopes?: string[] }): string {
    const payload = Buffer.from(JSON.stringify({
      sub: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      scopes: user.scopes ?? [],
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })).toString('base64url');
    const signature = createHmac('sha256', this.sessionSecret()).update(payload).digest('base64url');

    return `${payload}.${signature}`;
  }

  private normalizeDeliveryAddresses(value: unknown): Array<{ id: string; label: string; street: string; postalCode: string; city: string }> {
    if (!Array.isArray(value)) return [];
    return value.slice(0, 10).map((entry: any, index) => ({
      id: String(entry?.id ?? `address-${index + 1}`).slice(0, 80),
      label: String(entry?.label ?? 'Adres').trim().slice(0, 80),
      street: String(entry?.street ?? '').trim().slice(0, 160),
      postalCode: String(entry?.postalCode ?? '').trim().slice(0, 12),
      city: String(entry?.city ?? '').trim().slice(0, 100),
    })).filter((entry) => entry.street && /^\d{2}-\d{3}$/.test(entry.postalCode) && entry.city);
  }

  private verifySessionToken(authorization: string): SessionTokenPayload | null {
    const token = authorization.startsWith('Bearer ') ? authorization.slice('Bearer '.length).trim() : '';
    const [payload, signature] = token.split('.');
    if (!payload || !signature) return null;

    const expected = createHmac('sha256', this.sessionSecret()).update(payload).digest('base64url');
    const expectedBuffer = Buffer.from(expected);
    const signatureBuffer = Buffer.from(signature);
    if (expectedBuffer.length !== signatureBuffer.length || !timingSafeEqual(expectedBuffer, signatureBuffer)) return null;

    try {
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as SessionTokenPayload;
      return decoded.exp && decoded.exp > Date.now() ? decoded : null;
    } catch {
      return null;
    }
  }

  private sessionSecret(): string {
    const secret = process.env.IDENTITY_SESSION_SECRET ?? process.env.AUTH_SESSION_SECRET;
    if (!secret) {
      throw new Error('IDENTITY_SESSION_SECRET or AUTH_SESSION_SECRET is required');
    }

    return secret;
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

  private confirmationUrl(token: string): string {
    const publicUrl = (process.env.APP_PUBLIC_URL ?? process.env.PUBLIC_APP_URL ?? 'http://localhost:4300').replace(/\/$/, '');
    return `${publicUrl}/potwierdzenie-rejestracji?token=${encodeURIComponent(token)}`;
  }

  private passwordResetUrl(token: string): string {
    const publicUrl = (process.env.APP_PUBLIC_URL ?? process.env.PUBLIC_APP_URL ?? 'http://localhost:4300').replace(/\/$/, '');
    return `${publicUrl}/reset-hasla?token=${encodeURIComponent(token)}`;
  }

  private tokenHash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private isEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  private async deliverPasswordResetEmail(email: string, username: string, token: string): Promise<void> {
    const resetUrl = this.passwordResetUrl(token);
    try {
      await this.mail.send({
        to: email,
        subject: 'Ustaw nowe hasło w Króliczej Norze',
        text: [`Cześć ${username},`, '', `Ustaw nowe hasło, korzystając z linku: ${resetUrl}`, '', 'Link jest ważny przez godzinę. Jeśli to nie Ty prosisz o zmianę hasła, zignoruj tę wiadomość.'].join('\n'),
        html: [`<p>Cześć ${this.escapeHtml(username)},</p>`, `<p><a href="${resetUrl}">Ustaw nowe hasło</a></p>`, '<p>Link jest ważny przez godzinę. Jeśli to nie Ty prosisz o zmianę hasła, zignoruj tę wiadomość.</p>'].join(''),
      });
    } catch (error) {
      console.error('[identity-api] password reset email failed', error);
      throw new BadRequestException('Nie udało się wysłać wiadomości. Spróbuj ponownie za chwilę.');
    }
  }

  private normalizeLimit(limit?: number): number | undefined {
    if (limit === undefined || limit === null) {
      return undefined;
    }

    const parsedLimit = Number(limit);
    return Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.floor(parsedLimit) : undefined;
  }

  private async deliverConfirmationEmail(email: string, username: string, token: string): Promise<void> {
    try {
      await this.sendConfirmationEmail(email, username, token);
    } catch (error) {
      console.error('[identity-api] confirmation email failed', error);
      throw new BadRequestException('Nie udało się wysłać maila potwierdzającego rejestrację. Spróbuj ponownie za chwilę.');
    }
  }

  private async sendConfirmationEmail(email: string, username: string, token: string): Promise<void> {
    const confirmationUrl = this.confirmationUrl(token);
    await this.mail.send({
      to: email,
      subject: 'Potwierdź rejestrację w Króliczej Norze',
      text: [
        `Cześć ${username},`,
        '',
        'dziękujemy za rejestrację w Króliczej Norze.',
        `Potwierdź adres e-mail, klikając w link: ${confirmationUrl}`,
        '',
        'Jeśli to nie Ty zakładasz konto, zignoruj tę wiadomość.',
      ].join('\n'),
      html: [
        `<p>Cześć ${this.escapeHtml(username)},</p>`,
        '<p>Dziękujemy za rejestrację w Króliczej Norze.</p>',
        `<p><a href="${confirmationUrl}">Potwierdź adres e-mail</a></p>`,
        '<p>Jeśli to nie Ty zakładasz konto, zignoruj tę wiadomość.</p>',
      ].join(''),
    });
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
