import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { AuthService } from '../auth.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const auth = app.get(AuthService);
  const result = await auth.resendUnconfirmedConfirmationEmails();

  console.log(JSON.stringify(result, null, 2));

  await app.close();
}

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
