import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { CmsModule } from './cms/cms.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [PrismaModule, CmsModule, AuthModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
