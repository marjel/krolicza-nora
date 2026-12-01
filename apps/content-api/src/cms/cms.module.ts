import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { MailModule } from '../mail.module';
import { AdminAuthService } from './admin-auth.service';
import { CmsController } from './cms.controller';
import { CmsService } from './cms.service';
import { SearchConsoleService } from './search-console.service';

@Module({
  imports: [PrismaModule, MailModule],
  controllers: [CmsController],
  providers: [CmsService, AdminAuthService, SearchConsoleService],
})
export class CmsModule {}
