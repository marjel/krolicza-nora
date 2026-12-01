import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { mkdirSync } from 'node:fs';
import { AppModule } from './app.module';
import { uploadsPath } from './uploads-path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Behind Caddy on a private Docker network: take the client IP from X-Forwarded-For
  // (used by petition rate limits).
  app.set('trust proxy', 'loopback, linklocal, uniquelocal');
  mkdirSync(uploadsPath, { recursive: true });
  app.useStaticAssets(uploadsPath, { prefix: '/api/uploads/' });
  app.enableCors({
    origin: [
      'http://localhost:4200',
      'http://127.0.0.1:4200',
      'http://localhost:4300',
      'http://127.0.0.1:4300',
      'http://localhost:4400',
      'http://127.0.0.1:4400',
    ],
  });
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
