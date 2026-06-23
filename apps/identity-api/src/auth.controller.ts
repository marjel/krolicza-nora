import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('health')
  health() { return { service: 'identity-api', status: 'ok' }; }

  @Post('login')
  login(@Body() body: { username?: string; password?: string }) {
    return this.auth.login(body.username ?? '', body.password ?? '');
  }

  @Post('register')
  register(@Body() body: { username?: string; email?: string; password?: string }) {
    return this.auth.register(body);
  }

  @Get('confirm-email/:token')
  confirmEmail(@Param('token') token: string) {
    return this.auth.confirmEmail(token);
  }

  @Get('me')
  profile(@Query('username') username = '') {
    return this.auth.profile(username);
  }

  @Put('me')
  updateProfile(@Query('username') username = '', @Body() body: { username?: string; firstName?: string; lastName?: string; phone?: string; city?: string }) {
    return this.auth.updateProfile(username, body);
  }
}
