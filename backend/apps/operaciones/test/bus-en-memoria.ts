import { DomainEvent, EventBus } from '@app/shared-kernel';

/** Doble del bus: guarda lo publicado en lugar de enviarlo a Kafka. */
export class BusEnMemoria extends EventBus {
  publicados: DomainEvent[] = [];

  publicar(eventos: DomainEvent[]): Promise<void> {
    this.publicados.push(...eventos);
    return Promise.resolve();
  }
}
