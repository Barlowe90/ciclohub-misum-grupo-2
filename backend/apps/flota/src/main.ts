import { NestFactory } from '@nestjs/core';
import { FlotaModule } from './flota.module';

async function bootstrap() {
  const app = await NestFactory.create(FlotaModule);
  await app.listen(process.env.port ?? 3000);
}
void bootstrap();
