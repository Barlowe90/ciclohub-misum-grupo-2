import { DomainEvent } from './domain-event';

/**
 * Agregados. Acumula los eventos de dominio producidos por sus
 * operaciones hasta que la capa de aplicación los extrae para publicarlos.
 */
export abstract class AggregateRoot {
  private readonly eventos: DomainEvent[] = [];

  /** Registra los eventos */
  protected registrar(evento: DomainEvent): void {
    this.eventos.push(evento);
  }

  /** Extrae los eventos */
  extraerEventos(): DomainEvent[] {
    return this.eventos.splice(0, this.eventos.length);
  }
}
