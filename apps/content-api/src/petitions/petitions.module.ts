import { Module } from '@nestjs/common';

import { AdminAuthService } from '../cms/admin-auth.service';
import { MailModule } from '../mail.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PetitionAdminAccessService } from './petition-admin-access.service';
import { PetitionDocumentsService } from './petition-documents.service';
import { PetitionMailService } from './petition-mail.service';
import { PetitionOriginGuard } from './petition-origin.guard';
import { PetitionRecoveryService } from './petition-recovery.service';
import { PetitionRetentionService } from './petition-retention.service';
import { PetitionSignaturesService } from './petition-signatures.service';
import { PetitionsAdminController } from './petitions-admin.controller';
import { PetitionsAdminService } from './petitions-admin.service';
import { PetitionsController } from './petitions.controller';
import { PetitionsService } from './petitions.service';

@Module({
  imports: [PrismaModule, MailModule],
  controllers: [PetitionsController, PetitionsAdminController],
  providers: [
    AdminAuthService,
    PetitionAdminAccessService,
    PetitionDocumentsService,
    PetitionMailService,
    PetitionOriginGuard,
    PetitionRecoveryService,
    PetitionRetentionService,
    PetitionSignaturesService,
    PetitionsAdminService,
    PetitionsService,
  ],
})
export class PetitionsModule {}
