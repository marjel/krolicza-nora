import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { MailService } from '../mail.service';
import { AdminAuthService } from './admin-auth.service';
import { CmsController } from './cms.controller';
import { CmsService } from './cms.service';
import { SearchConsoleService } from './search-console.service';

@Module({
  imports: [PrismaModule],
  controllers: [CmsController],
  providers: [CmsService, MailService, AdminAuthService, SearchConsoleService],
})
export class CmsModule {}
