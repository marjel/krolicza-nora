import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CmsModule } from './cms/cms.module';
import { PetitionsModule } from './petitions/petitions.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [PrismaModule, CmsModule, PetitionsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
