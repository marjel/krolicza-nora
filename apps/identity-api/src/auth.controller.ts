import { Body, Controller, Get, Headers, Param, Post, Put, Query, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('health')
  health() { return { service: 'identity-api', status: 'ok' }; }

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
  profile(@Query('username') username = '') {
    return this.auth.profile(username);
  }

  @Put('me')
  updateProfile(@Query('username') username = '', @Body() body: { username?: string; firstName?: string; lastName?: string; phone?: string; city?: string; deliveryAddresses?: unknown[] }) {
    return this.auth.updateProfile(username, body);
  }
}
