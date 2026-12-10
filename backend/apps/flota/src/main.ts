import { NestFactory } from '@nestjs/core';
import { FlotaModule } from './flota.module';

async function bootstrap() {
  const app = await NestFactory.create(FlotaModule);
  await app.listen(process.env.PORT ?? 3002);
}
void bootstrap();
