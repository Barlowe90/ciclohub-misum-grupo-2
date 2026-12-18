/**
 * Hecho relevante del dominio. Los agregados los registran y la capa de
 * aplicación los publica (por ejemplo, en RabbitMQ) tras persistir el cambio.
 */
export abstract class DomainEvent {
  abstract readonly nombre: string;

  protected constructor(
    readonly agregadoId: string,
    readonly ocurridoEn: Date,
  ) {}
}
