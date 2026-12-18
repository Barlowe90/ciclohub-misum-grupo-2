import { DomainEvent } from './domain-event';

/**
 * Raíz de agregado: acumula los eventos de dominio producidos por sus
 * operaciones hasta que la capa de aplicación los extrae para publicarlos.
 */
export abstract class AggregateRoot {
  private readonly eventos: DomainEvent[] = [];

  protected registrar(evento: DomainEvent): void {
    this.eventos.push(evento);
  }

  extraerEventos(): DomainEvent[] {
    return this.eventos.splice(0, this.eventos.length);
  }
}
