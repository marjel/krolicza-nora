import { Module } from '@nestjs/common';

import { AdminAuthService } from '../cms/admin-auth.service';
import { MailModule } from '../mail.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PetitionAdminAccessService } from './petition-admin-access.service';
import { PetitionsEnabledGuard } from './petitions-enabled.guard';
import { PetitionsController } from './petitions.controller';
import { PetitionsService } from './petitions.service';

@Module({
  imports: [PrismaModule, MailModule],
  controllers: [PetitionsController],
  providers: [
    PetitionsService,
    PetitionsEnabledGuard,
    PetitionAdminAccessService,
    AdminAuthService,
  ],
})
export class PetitionsModule {}
