import { brokersKafka } from '@app/kafka';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { FlotaModule } from './flota.module';

async function bootstrap() {
  const app = await NestFactory.create(FlotaModule);
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: { clientId: 'flota', brokers: brokersKafka() },
      consumer: { groupId: 'flota' },
      // La primera vez lee también los eventos publicados antes de arrancar.
      subscribe: { fromBeginning: true },
    },
  });
  await app.startAllMicroservices();
  await app.listen(process.env.PORT ?? 3002);
}
void bootstrap();
