import { EventBus } from '@app/shared-kernel';
import { DynamicModule, Module } from '@nestjs/common';
import { ClientKafka, ClientsModule, Transport } from '@nestjs/microservices';
import { KafkaEventPublisher } from './kafka-event-publisher';
import { brokersKafka } from './kafka.config';

@Module({})
export class KafkaModule {
  static registrar(microservicio: string): DynamicModule {
    return {
      module: KafkaModule,
      global: true,
      imports: [
        ClientsModule.register([
          {
            name: 'KAFKA_SERVICE',
            transport: Transport.KAFKA,
            options: {
              client: {
                clientId: microservicio,
                brokers: brokersKafka(),
                retry: { retries: 1 },
              },
              producerOnlyMode: true,
            },
          },
        ]),
      ],
      providers: [
        {
          provide: EventBus,
          useFactory: (kafkaClient: ClientKafka) =>
            new KafkaEventPublisher(kafkaClient, `${microservicio}-events`),
          inject: ['KAFKA_SERVICE'],
        },
      ],
      exports: [EventBus],
    };
  }
}
