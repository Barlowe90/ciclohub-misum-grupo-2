import { DomainEvent, EventBus } from '@app/shared-kernel';
import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';

/** Publica los eventos de un microservicio en su topic. */
export class KafkaEventPublisher extends EventBus implements OnModuleInit, OnModuleDestroy {
  constructor(
    private readonly kafkaClient: ClientKafka,
    private readonly topic: string,
  ) {
    super();
  }

  async onModuleInit(): Promise<void> {
    await this.kafkaClient.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.kafkaClient.close();
  }

  async publicar(eventos: DomainEvent[]): Promise<void> {
    for (const evento of eventos) {
      const mensaje = {
        key: evento.agregadoId,
        value: { event: evento.nombre, data: evento },
      };
      await lastValueFrom(this.kafkaClient.emit(this.topic, mensaje));
    }
  }
}
