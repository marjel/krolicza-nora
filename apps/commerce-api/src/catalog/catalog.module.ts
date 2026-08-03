import { Module } from '@nestjs/common';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';
import { MailService } from '../mail.service';

@Module({
  controllers: [CatalogController],
  providers: [CatalogService, MailService],
})
export class CatalogModule {}
