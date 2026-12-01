import { Module } from '@nestjs/common';

import { MailService } from './mail.service';

/** Shares MailService between the CMS and the petitions module. */
@Module({
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
