import { Body, Controller, Post } from '@nestjs/common';

import { AuthService } from './auth.service';

interface LoginBody {
  username?: string;
  password?: string;
}

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() body: LoginBody) {
    return this.authService.login(body.username ?? '', body.password ?? '');
  }
}
