import { brokersKafka } from '@app/kafka';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { OperacionesModule } from './operaciones.module';

async function bootstrap() {
  const app = await NestFactory.create(OperacionesModule);
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: { clientId: 'operaciones', brokers: brokersKafka() },
      consumer: { groupId: 'operaciones' },
      // La primera vez lee también los eventos publicados antes de arrancar.
      subscribe: { fromBeginning: true },
    },
  });
  await app.startAllMicroservices();
  await app.listen(process.env.PORT ?? 3003);
}
void bootstrap();
