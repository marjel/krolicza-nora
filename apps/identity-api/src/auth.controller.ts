import { Body, Controller, Get, Headers, Param, Post, Put, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('health')
  health() {
    return this.auth.health();
  }

  @Get('session')
  session(@Headers('authorization') authorization = '') {
    return this.auth.validateSession(authorization);
  }

  @Post('login')
  login(@Body() body: { username?: string; password?: string }) {
    return this.auth.login(body.username ?? '', body.password ?? '');
  }

  @Post('forgot-password')
  forgotPassword(@Body() body: { email?: string }) {
    return this.auth.forgotPassword(body.email ?? '');
  }

  @Post('reset-password')
  resetPassword(@Body() body: { token?: string; password?: string }) {
    return this.auth.resetPassword(body.token ?? '', body.password ?? '');
  }

  @Post('register')
  register(@Body() body: { username?: string; email?: string; password?: string }) {
    return this.auth.register(body);
  }

  @Get('confirm-email/:token')
  confirmEmail(@Param('token') token: string) {
    return this.auth.confirmEmail(token);
  }

  @Post('resend-confirmation-emails')
  resendConfirmationEmails(
    @Headers('x-resend-confirmation-secret') secret: string | undefined,
    @Body() body: { limit?: number },
  ) {
    const expectedSecret = process.env.IDENTITY_RESEND_CONFIRMATION_SECRET ?? process.env.RESEND_CONFIRMATION_SECRET;
    if (!expectedSecret || secret !== expectedSecret) {
      throw new UnauthorizedException('Nieprawidłowy sekret wysyłki potwierdzeń.');
    }

    return this.auth.resendUnconfirmedConfirmationEmails(body.limit);
  }

  @Get('me')
  profile(@Headers('authorization') authorization = '') {
    return this.auth.profile(authorization);
  }

  @Get('me/shop')
  shopProfile(@Headers('authorization') authorization = '') {
    return this.auth.shopProfile(authorization);
  }

  @Get('me/social')
  socialProfile(@Headers('authorization') authorization = '') {
    return this.auth.socialProfile(authorization);
  }

  @Post('me/social/opt-in')
  optInSocial(
    @Headers('authorization') authorization = '',
    @Body() body: { acceptedTerms?: boolean },
  ) {
    return this.auth.optInSocial(authorization, Boolean(body?.acceptedTerms));
  }

  @Put('me')
  updateProfile(
    @Headers('authorization') authorization = '',
    @Body() body: { username?: string; firstName?: string; lastName?: string; phone?: string; city?: string; deliveryAddresses?: unknown[] },
  ) {
    return this.auth.updateProfile(authorization, body);
  }

  @Get('admin/users')
  listAdminUsers(@Headers('authorization') authorization = '') {
    return this.auth.listAdminUsers(authorization);
  }

  @Put('admin/users/:id/access')
  updateAdminUserAccess(
    @Headers('authorization') authorization = '',
    @Param('id') id: string,
    @Body() body: { role?: 'admin' | 'user' | 'ADMIN' | 'USER'; scopes?: string[]; isActive?: boolean },
  ) {
    return this.auth.updateAdminUserAccess(authorization, id, body);
  }

  @Post('admin/users/:id/confirm-email')
  confirmAdminUserEmail(
    @Headers('authorization') authorization = '',
    @Param('id') id: string,
  ) {
    return this.auth.confirmAdminUserEmail(authorization, id);
  }

  @Post('admin/users/:id/resend-confirmation')
  resendAdminUserConfirmation(
    @Headers('authorization') authorization = '',
    @Param('id') id: string,
  ) {
    return this.auth.resendAdminUserConfirmation(authorization, id);
  }
}
