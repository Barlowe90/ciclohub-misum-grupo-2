import { NestFactory } from '@nestjs/core';
import { OperacionesModule } from './operaciones.module';

async function bootstrap() {
  const app = await NestFactory.create(OperacionesModule);
  await app.listen(process.env.PORT ?? 3003);
}
void bootstrap();
