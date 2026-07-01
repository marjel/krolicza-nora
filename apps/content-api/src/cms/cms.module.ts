import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { MailService } from '../mail.service';
import { CmsController } from './cms.controller';
import { CmsService } from './cms.service';

@Module({
  imports: [PrismaModule],
  controllers: [CmsController],
  providers: [CmsService, MailService],
})
export class CmsModule {}
