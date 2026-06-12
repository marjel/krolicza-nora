import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: ['http://localhost:4200', 'http://127.0.0.1:4200', 'http://localhost:4300', 'http://127.0.0.1:4300'],
  });
  await app.listen(process.env.PORT ?? 3001);
}

bootstrap();
