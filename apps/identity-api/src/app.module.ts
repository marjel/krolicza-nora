import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { MailService } from './mail.service';
import { PrismaService } from './prisma.service';

@Module({
  controllers: [AuthController],
  providers: [AuthService, MailService, PrismaService],
})
export class AppModule {}
