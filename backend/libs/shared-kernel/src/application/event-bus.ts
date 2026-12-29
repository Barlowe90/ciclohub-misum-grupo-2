import { DomainEvent } from '../domain/domain-event';

/** Puerto para publicar los eventos del dominio a los demás microservicios. */
export abstract class EventBus {
  abstract publicar(eventos: DomainEvent[]): Promise<void>;
}
